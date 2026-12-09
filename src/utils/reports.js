import { addMonths, endOfMonth, format, parseISO, startOfMonth, subMonths } from 'date-fns'
import { TRANSACTION_TYPES } from '../models/transaction'
import { appNow, currencyCode } from './finance'
import { calculateAccountBalances, getBalanceDistribution } from './accounts'
import {
  BUDGET_STATUS,
  calculateBudgetProgress,
  sortByUtilization,
  summarizeBudgets,
} from './budgets'
import { buildExpenseBreakdown, monthTotals } from './dashboard'

export const REPORT_PRESETS = {
  CURRENT_MONTH: 'CURRENT_MONTH',
  PREVIOUS_MONTH: 'PREVIOUS_MONTH',
  LAST_6_MONTHS: 'LAST_6_MONTHS',
  LAST_12_MONTHS: 'LAST_12_MONTHS',
  CURRENT_YEAR: 'CURRENT_YEAR',
  CUSTOM: 'CUSTOM',
}

export const REPORT_PRESET_LABELS = {
  CURRENT_MONTH: 'Current month',
  PREVIOUS_MONTH: 'Previous month',
  LAST_6_MONTHS: 'Last 6 months',
  LAST_12_MONTHS: 'Last 12 months',
  CURRENT_YEAR: 'Current year',
  CUSTOM: 'Custom range',
}

const DATE_FORMAT = 'yyyy-MM-dd'
const TREND_CATEGORY_LIMIT = 5
const round = (value) => Math.round(value * 100) / 100
const toDate = (date) => format(date, DATE_FORMAT)

// Returns { startDate, endDate } (inclusive, yyyy-MM-dd), or null for an incomplete/invalid custom range.
export function resolveDateRange({ preset, customStart, customEnd }, now = appNow()) {
  const monthRange = (start, end) => ({ startDate: toDate(startOfMonth(start)), endDate: toDate(endOfMonth(end)) })

  switch (preset) {
    case REPORT_PRESETS.CURRENT_MONTH:
      return monthRange(now, now)
    case REPORT_PRESETS.PREVIOUS_MONTH:
      return monthRange(subMonths(now, 1), subMonths(now, 1))
    case REPORT_PRESETS.LAST_6_MONTHS:
      return monthRange(subMonths(now, 5), now)
    case REPORT_PRESETS.LAST_12_MONTHS:
      return monthRange(subMonths(now, 11), now)
    case REPORT_PRESETS.CURRENT_YEAR:
      return { startDate: `${now.getFullYear()}-01-01`, endDate: `${now.getFullYear()}-12-31` }
    case REPORT_PRESETS.CUSTOM:
      return customStart && customEnd && customStart <= customEnd ? { startDate: customStart, endDate: customEnd } : null
    default:
      return null
  }
}

export const filterByRange = (items, range) => items.filter((i) => i.date >= range.startDate && i.date <= range.endDate)

// Every calendar month touched by the range, in order.
export function getRangeMonths(range) {
  const last = startOfMonth(parseISO(range.endDate))
  const months = []
  for (let date = startOfMonth(parseISO(range.startDate)); date <= last; date = addMonths(date, 1)) {
    months.push({ key: format(date, 'yyyy-MM'), label: format(date, 'MMM yy') })
  }
  return months
}

// Income/expense per month. Reuses the dashboard's monthTotals; only transactions are passed,
// so transfers can never be counted.
export function buildMonthlySeries(rangeTransactions, months) {
  return months.map(({ key, label }) => {
    const { income, expenses } = monthTotals(rangeTransactions, key)
    return { key, month: label, income: round(income), expenses: round(expenses), net: round(income - expenses) }
  })
}

/**
 * Savings rate = net savings / income (null when there is no income).
 * Average monthly expenses = expenses / months that have started, so future months in
 * "Current year" do not dilute the average.
 */
export function buildOverview(series, now = appNow()) {
  const income = round(series.reduce((sum, m) => sum + m.income, 0))
  const expenses = round(series.reduce((sum, m) => sum + m.expenses, 0))
  const net = round(income - expenses)
  const today = toDate(now)
  const elapsedMonths = Math.max(1, series.filter((m) => `${m.key}-01` <= today).length)

  return {
    income,
    expenses,
    net,
    savingsRate: income > 0 ? (net / income) * 100 : null,
    averageMonthlyExpenses: round(expenses / elapsedMonths),
    monthCount: series.length,
    elapsedMonths,
  }
}

// Monthly spending per top category. Pass transactions already limited to the range;
// monthKey '' makes the dashboard breakdown include every passed transaction.
export const buildRangeExpenseBreakdown = (rangeTransactions, categories) =>
  buildExpenseBreakdown(rangeTransactions, categories, '')

export function buildCategoryTrends(rangeTransactions, breakdownItems, months, limit = TREND_CATEGORY_LIMIT) {
  const top = breakdownItems.slice(0, limit)
  const rows = new Map(months.map((m) => [m.key, { month: m.label, ...Object.fromEntries(top.map((c) => [c.id, 0])) }]))

  for (const t of rangeTransactions) {
    const row = rows.get(t.date.slice(0, 7))
    if (t.type === TRANSACTION_TYPES.EXPENSE && row && t.categoryId in row) row[t.categoryId] += t.amount
  }

  const data = [...rows.values()].map((row) =>
    Object.fromEntries(Object.entries(row).map(([key, value]) => [key, typeof value === 'number' ? round(value) : value])),
  )
  return { series: top.map(({ id, name, color }) => ({ id, name, color })), data }
}

/**
 * Balances come from the shared balance function (including transfers) as of the range end.
 * Income/expenses per account are computed from range transactions only, with no transfers.
 */
export function buildAccountAnalysis(accounts, rangeTransactions, allTransactions, transfers, range, goalEntries = []) {
  const balances = calculateAccountBalances(accounts, allTransactions, transfers, { asOf: range.endDate, goalEntries })
  const activity = calculateAccountBalances(accounts, rangeTransactions, [])

  const rows = accounts.map((a) => {
    const { income, expenses } = activity.get(a.id)
    return {
      id: a.id,
      name: a.name,
      type: a.type,
      isActive: a.isActive,
      balance: balances.get(a.id).balance,
      income: round(income),
      expenses: round(expenses),
      net: round(income - expenses),
    }
  })
  return { rows, distribution: getBalanceDistribution(accounts, balances) }
}

// Budgets whose period overlaps the range. Each keeps its own full period for spending,
// exactly like the Budgets page (calculateBudgetProgress).
export const selectBudgetsInRange = (budgets, range) =>
  budgets.filter((b) => b.startDate <= range.endDate && b.endDate >= range.startDate)

export function buildBudgetAnalysis(budgets, allTransactions, categories, range) {
  const progress = sortByUtilization(selectBudgetsInRange(budgets, range).map((b) => calculateBudgetProgress(b, allTransactions)))

  const byCategory = new Map()
  for (const p of progress) {
    const entry = byCategory.get(p.budget.categoryId) ?? { budget: 0, spent: 0 }
    entry.budget += p.budget.amount
    entry.spent += p.spent
    byCategory.set(p.budget.categoryId, entry)
  }
  const chartData = [...byCategory.entries()].map(([categoryId, v]) => ({
    name: categories.find((c) => c.id === categoryId)?.name ?? 'Unknown',
    budget: round(v.budget),
    spent: round(v.spent),
  }))

  return {
    progress,
    summary: summarizeBudgets(progress),
    chartData,
    overspending: progress.filter((p) => p.status === BUDGET_STATUS.EXCEEDED),
  }
}

export function buildReport({ transactions, accounts, categories, transfers, budgets, goalEntries = [], range, now = appNow() }) {
  const rangeTransactions = filterByRange(transactions, range)
  const months = getRangeMonths(range)
  const series = buildMonthlySeries(rangeTransactions, months)
  const breakdown = buildRangeExpenseBreakdown(rangeTransactions, categories)

  return {
    range,
    rangeTransactions,
    series,
    overview: buildOverview(series, now),
    breakdown,
    trends: buildCategoryTrends(rangeTransactions, breakdown.items, months),
    accounts: buildAccountAnalysis(accounts, rangeTransactions, transactions, transfers, range, goalEntries),
    budgets: buildBudgetAnalysis(budgets, transactions, categories, range),
  }
}

// ---- CSV export rows (built from the already-filtered report) ----

export const exportFileName = (kind, range) => `${kind}_${range.startDate}_to_${range.endDate}.csv`

export function transactionExportRows(rangeTransactions, categoryById, accountById) {
  const sorted = [...rangeTransactions].sort((a, b) => a.date.localeCompare(b.date))
  return [
    ['Date', 'Title', 'Type', 'Category', 'Account', `Amount (${currencyCode()})`, 'Status', 'Description'],
    ...sorted.map((t) => [
      t.date,
      t.title,
      t.type,
      categoryById.get(t.categoryId)?.name ?? 'Uncategorized',
      accountById.get(t.accountId)?.name ?? 'Unknown',
      t.amount,
      t.status ?? 'completed',
      t.description ?? '',
    ]),
  ]
}

export function categoryExportRows(breakdown) {
  return [
    ['Category', `Amount (${currencyCode()})`, 'Share of expenses (%)'],
    ...breakdown.items.map((i) => [i.name, round(i.value), round(i.percent)]),
    ['Total', round(breakdown.total), breakdown.total > 0 ? 100 : 0],
  ]
}

export function monthlyExportRows(series) {
  return [
    ['Month', `Income (${currencyCode()})`, `Expenses (${currencyCode()})`, `Net savings (${currencyCode()})`, 'Savings rate (%)'],
    ...series.map((m) => [m.key, m.income, m.expenses, m.net, m.income > 0 ? round((m.net / m.income) * 100) : '']),
  ]
}
