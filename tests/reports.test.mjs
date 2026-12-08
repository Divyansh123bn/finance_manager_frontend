import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { createHarness } from './helpers.mjs'

const NOW = new Date(2026, 2, 15) // 15 March 2026

const categories = [
  { id: 'food', name: 'Food', type: 'EXPENSE', color: '#f00' },
  { id: 'rent', name: 'Rent', type: 'EXPENSE', color: '#0f0' },
  { id: 'salary', name: 'Salary', type: 'INCOME', color: '#00f' },
]
const accounts = [
  { id: 'a1', name: 'Main', type: 'BANK', openingBalance: 1000, isActive: true },
  { id: 'a2', name: 'Cash', type: 'CASH', openingBalance: 0, isActive: true },
]
const tx = (id, date, type, amount, categoryId, accountId = 'a1') => ({ id, title: `T ${id}`, date, type, amount, categoryId, accountId, description: '', status: 'completed' })
const transactions = [
  tx('t1', '2026-01-05', 'INCOME', 5000, 'salary'),
  tx('t2', '2026-01-10', 'EXPENSE', 1000, 'food'),
  tx('t3', '2026-02-05', 'INCOME', 5000, 'salary'),
  tx('t4', '2026-02-20', 'EXPENSE', 2000, 'rent'),
  tx('t5', '2026-03-05', 'INCOME', 6000, 'salary'),
  tx('t6', '2026-03-10', 'EXPENSE', 500, 'food'),
  tx('t7', '2025-12-15', 'EXPENSE', 300, 'food'),
]
const transfers = [{ id: 'tr', fromAccountId: 'a1', toAccountId: 'a2', amount: 800, date: '2026-02-10' }]
const bud = (id, categoryId, period, startDate, endDate, amount) => ({ id, categoryId, period, startDate, endDate, amount, alertThreshold: 75 })
const budgets = [
  bud('b-mar', 'food', 'MONTHLY', '2026-03-01', '2026-03-31', 400),
  bud('b-feb', 'food', 'MONTHLY', '2026-02-01', '2026-02-28', 2000),
  bud('b-year', 'rent', 'YEARLY', '2026-01-01', '2026-12-31', 10000),
]

let h, R, csv, B
before(async () => {
  h = await createHarness()
  R = await h.load('/src/utils/reports.js')
  csv = await h.load('/src/utils/csv.js')
  B = await h.load('/src/utils/budgets.js')
})
after(() => h.close())

const report = (preset, over = {}) =>
  R.buildReport({
    transactions, accounts, categories, transfers, budgets, now: NOW,
    range: R.resolveDateRange({ preset, ...over }, NOW),
  })

describe('date range filters', () => {
  const range = (preset, extra) => R.resolveDateRange({ preset, ...extra }, NOW)
  it('resolves every preset', () => {
    assert.deepEqual(range('CURRENT_MONTH'), { startDate: '2026-03-01', endDate: '2026-03-31' })
    assert.deepEqual(range('PREVIOUS_MONTH'), { startDate: '2026-02-01', endDate: '2026-02-28' })
    assert.deepEqual(range('LAST_6_MONTHS'), { startDate: '2025-10-01', endDate: '2026-03-31' })
    assert.deepEqual(range('LAST_12_MONTHS'), { startDate: '2025-04-01', endDate: '2026-03-31' })
    assert.deepEqual(range('CURRENT_YEAR'), { startDate: '2026-01-01', endDate: '2026-12-31' })
  })
  it('validates custom ranges', () => {
    assert.deepEqual(range('CUSTOM', { customStart: '2026-01-10', customEnd: '2026-02-10' }), { startDate: '2026-01-10', endDate: '2026-02-10' })
    assert.equal(range('CUSTOM', { customStart: '', customEnd: '2026-02-10' }), null)
    assert.equal(range('CUSTOM', { customStart: '2026-03-01', customEnd: '2026-02-01' }), null)
  })
  it('limits transactions to the range, boundaries included', () => {
    const custom = report('CUSTOM', { customStart: '2026-01-10', customEnd: '2026-03-05' })
    assert.deepEqual(custom.rangeTransactions.map((t) => t.id).sort(), ['t2', 't3', 't4', 't5'])
  })
})

describe('overview and monthly series', () => {
  it('totals income, expenses, savings, rate and average (current year)', () => {
    const { overview, series } = report('CURRENT_YEAR')
    assert.equal(series.length, 12)
    assert.equal(overview.income, 16000)
    assert.equal(overview.expenses, 3500)
    assert.equal(overview.net, 12500)
    assert.equal(overview.savingsRate, 78.125)
    assert.equal(overview.elapsedMonths, 3) // future months do not dilute the average
    assert.equal(overview.averageMonthlyExpenses, 1166.67)
    assert.equal(series[0].income, 5000)
    assert.equal(series[0].net, 4000)
  })
  it('supports 6 and 12 month windows', () => {
    assert.equal(report('LAST_6_MONTHS').series.length, 6)
    assert.equal(report('LAST_12_MONTHS').series.length, 12)
    assert.equal(report('LAST_6_MONTHS').overview.expenses, 3800) // includes Dec 2025
    assert.equal(report('CURRENT_MONTH').overview.expenses, 500)
  })
  it('handles empty data without NaN or division by zero', () => {
    const empty = R.buildReport({ transactions: [], accounts, categories, transfers: [], budgets: [], now: NOW, range: R.resolveDateRange({ preset: 'LAST_6_MONTHS' }, NOW) })
    assert.equal(empty.overview.income, 0)
    assert.equal(empty.overview.savingsRate, null)
    assert.equal(empty.overview.averageMonthlyExpenses, 0)
    assert.deepEqual(empty.breakdown, { total: 0, items: [] })
    assert.equal(empty.trends.series.length, 0)
    assert.ok(empty.series.every((m) => [m.income, m.expenses, m.net].every(Number.isFinite)))
  })
})

describe('transfers', () => {
  it('never change income or expense figures', () => {
    const withTransfers = report('CURRENT_YEAR')
    const without = R.buildReport({ transactions, accounts, categories, transfers: [], budgets, now: NOW, range: R.resolveDateRange({ preset: 'CURRENT_YEAR' }, NOW) })
    assert.deepEqual(withTransfers.overview, without.overview)
    assert.deepEqual(withTransfers.series, without.series)
    assert.deepEqual(withTransfers.breakdown, without.breakdown)
    const row = (rep, id) => rep.accounts.rows.find((a) => a.id === id)
    assert.equal(row(withTransfers, 'a1').income, row(without, 'a1').income)
    assert.equal(row(withTransfers, 'a2').income, 0)
    assert.equal(row(withTransfers, 'a2').expenses, 0)
  })
  it('do move account balances, and total balance is unchanged', () => {
    const rows = report('CURRENT_YEAR').accounts.rows
    assert.equal(rows.find((a) => a.id === 'a1').balance, 1000 + 16000 - 3500 - 300 - 800) // all-time: includes the Dec 2025 expense
    assert.equal(rows.find((a) => a.id === 'a2').balance, 800)
    assert.equal(rows.reduce((s, a) => s + a.balance, 0), 1000 + 16000 - 3500 - 300)
  })
  it('report balances respect the end of the period', () => {
    const jan = report('CUSTOM', { customStart: '2026-01-01', customEnd: '2026-01-31' })
    // opening 1000 + Jan income 5000 - Jan food 1000 - Dec food 300; the Feb transfer is not yet applied
    assert.equal(jan.accounts.rows.find((a) => a.id === 'a1').balance, 4700)
    assert.equal(jan.accounts.rows.find((a) => a.id === 'a2').balance, 0)
  })
})

describe('category analysis', () => {
  it('breaks down expenses with percentages that sum to 100', () => {
    const { breakdown } = report('CURRENT_YEAR')
    assert.equal(breakdown.total, 3500)
    assert.deepEqual(breakdown.items.map((i) => i.id), ['rent', 'food'])
    assert.equal(breakdown.items[0].percent.toFixed(2), '57.14')
    assert.ok(Math.abs(breakdown.items.reduce((s, i) => s + i.percent, 0) - 100) < 1e-9)
  })
  it('follows the selected period', () => {
    assert.deepEqual(report('PREVIOUS_MONTH').breakdown.items.map((i) => i.id), ['rent'])
  })
  it('builds monthly trends for top categories', () => {
    const { trends } = report('CURRENT_YEAR')
    assert.deepEqual(trends.series.map((s) => s.id), ['rent', 'food'])
    assert.equal(trends.data.length, 12)
    assert.equal(trends.data[0].food, 1000)
    assert.equal(trends.data[1].rent, 2000)
    assert.equal(trends.data[5].rent, 0)
  })
})

describe('budget analysis', () => {
  it('selects budgets overlapping the period and reuses budget calculations', () => {
    const { budgets: analysis } = report('CURRENT_MONTH')
    assert.deepEqual(analysis.progress.map((p) => p.budget.id).sort(), ['b-mar', 'b-year'])
    const direct = B.calculateBudgetProgress(budgets[0], transactions)
    const fromReport = analysis.progress.find((p) => p.budget.id === 'b-mar')
    assert.equal(fromReport.spent, direct.spent)
    assert.equal(fromReport.percent, direct.percent)
    assert.equal(analysis.summary.totalBudget, 10400)
    assert.equal(analysis.summary.overCount, 1)
    assert.deepEqual(analysis.overspending.map((p) => p.budget.id), ['b-mar'])
    assert.equal(analysis.overspending[0].overspent, 100)
  })
  it('changes with the filter and aggregates chart data by category', () => {
    assert.deepEqual(report('PREVIOUS_MONTH').budgets.progress.map((p) => p.budget.id).sort(), ['b-feb', 'b-year'])
    const year = report('CURRENT_YEAR').budgets.chartData
    assert.deepEqual(year.find((c) => c.name === 'Food'), { name: 'Food', budget: 2400, spent: 500 })
  })
})

describe('CSV export', () => {
  it('escapes quotes, commas, newlines and spreadsheet formulas', () => {
    const out = csv.toCsv([['a,b', 'say "hi"', '=SUM(1)', 5, -3, null, 'line\nbreak']])
    assert.ok(out.startsWith('﻿'))
    assert.equal(out.slice(1), '"a,b","say ""hi""",\'=SUM(1),5,-3,,"line\nbreak"')
  })
  it('exports only filtered transactions', () => {
    const rep = report('CURRENT_MONTH')
    const rows = R.transactionExportRows(rep.rangeTransactions, new Map(categories.map((c) => [c.id, c])), new Map(accounts.map((a) => [a.id, a])))
    assert.equal(rows.length, 3) // header + t5 + t6
    assert.deepEqual(rows.slice(1).map((r) => r[0]), ['2026-03-05', '2026-03-10'])
    assert.deepEqual(rows[1].slice(2, 6), ['INCOME', 'Salary', 'Main', 6000])
  })
  it('exports category and monthly summaries for the selected period', () => {
    const rep = report('CURRENT_YEAR')
    const cat = R.categoryExportRows(rep.breakdown)
    assert.deepEqual(cat.at(-1), ['Total', 3500, 100])
    assert.equal(cat.length, 4)
    const monthly = R.monthlyExportRows(report('LAST_6_MONTHS').series)
    assert.equal(monthly.length, 7)
    assert.deepEqual(monthly.find((r) => r[0] === '2026-02'), ['2026-02', 5000, 2000, 3000, 60])
    assert.equal(R.exportFileName('transactions', rep.range), 'transactions_2026-01-01_to_2026-12-31.csv')
  })
  it('exports a header-only total row safely for empty data', () => {
    const empty = R.categoryExportRows({ total: 0, items: [] })
    assert.deepEqual(empty, [['Category', 'Amount (INR)', 'Share of expenses (%)'], ['Total', 0, 0]])
  })
})
