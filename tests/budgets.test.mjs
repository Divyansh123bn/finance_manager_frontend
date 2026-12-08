import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { createHarness, request } from './helpers.mjs'

const categories = [
  { id: 'cat-food', name: 'Food', type: 'EXPENSE', color: '#f97316' },
  { id: 'cat-rent', name: 'Rent', type: 'EXPENSE', color: '#6366f1' },
  { id: 'cat-salary', name: 'Salary', type: 'INCOME', color: '#16a34a' },
]

const tx = (id, over) => ({
  id, title: id, amount: 100, type: 'EXPENSE', categoryId: 'cat-food', accountId: 'acc', date: '2026-03-10',
  description: '', status: 'completed', createdAt: '2026-03-10T00:00:00.000Z', updatedAt: '2026-03-10T00:00:00.000Z', ...over,
})

let h, models, budgets, dash
before(async () => {
  h = await createHarness()
  models = await h.load('/src/models/budget.js')
  budgets = await h.load('/src/utils/budgets.js')
  dash = await h.load('/src/utils/dashboard.js')
})
after(() => h.close())

const monthlyPayload = (over = {}) =>
  models.toBudgetPayload({ ...models.getEmptyBudgetValues({ period: 'MONTHLY', month: 3, year: 2026 }), name: 'Food', categoryId: 'cat-food', amount: '1000', ...over })

describe('budget model and validation', () => {
  const valid = () => ({ ...models.getEmptyBudgetValues({ period: 'MONTHLY', month: 3, year: 2026 }), name: 'Food', categoryId: 'cat-food', amount: '1000' })

  it('accepts a valid budget', () => {
    assert.deepEqual(models.validateBudget(valid(), [], categories), {})
  })
  it('requires name, category and amount', () => {
    const errors = models.validateBudget({ ...valid(), name: ' ', categoryId: '', amount: '' }, [], categories)
    assert.ok(errors.name && errors.categoryId && errors.amount)
  })
  it('rejects zero and negative amounts', () => {
    assert.ok(models.validateBudget({ ...valid(), amount: '0' }, [], categories).amount)
    assert.ok(models.validateBudget({ ...valid(), amount: '-5' }, [], categories).amount)
  })
  it('rejects income categories', () => {
    assert.match(models.validateBudget({ ...valid(), categoryId: 'cat-salary' }, [], categories).categoryId, /expense/i)
  })
  it('validates the alert threshold range', () => {
    for (const bad of ['0', '101', '7.5', '']) assert.ok(models.validateBudget({ ...valid(), alertThreshold: bad }, [], categories).alertThreshold, bad)
    assert.deepEqual(models.validateBudget({ ...valid(), alertThreshold: '100' }, [], categories), {})
  })
  it('prevents duplicate category budgets for the same period, but not across periods', () => {
    const existing = [{ id: 'b1', ...monthlyPayload() }]
    assert.match(models.validateBudget(valid(), existing, categories).categoryId, /already exists/)
    assert.deepEqual(models.validateBudget({ ...valid(), month: '4' }, existing, categories), {})
    assert.deepEqual(models.validateBudget({ ...valid(), period: 'YEARLY' }, existing, categories), {})
    assert.deepEqual(models.validateBudget({ ...valid(), categoryId: 'cat-rent' }, existing, categories), {})
  })
  it('lets a budget keep its own slot when editing', () => {
    const existing = [{ id: 'b1', ...monthlyPayload() }]
    assert.deepEqual(models.validateBudget(valid(), existing, categories, 'b1'), {})
  })
  it('derives start and end dates from the period', () => {
    assert.deepEqual(models.getBudgetRange('MONTHLY', 2, 2028), { startDate: '2028-02-01', endDate: '2028-02-29' })
    assert.deepEqual(models.getBudgetRange('YEARLY', null, 2026), { startDate: '2026-01-01', endDate: '2026-12-31' })
    const payload = models.toBudgetPayload({ ...valid(), period: 'YEARLY' })
    assert.equal(payload.month, null)
    assert.equal(payload.startDate, '2026-01-01')
  })
})

describe('spending calculation', () => {
  const budget = { id: 'b', categoryId: 'cat-food', amount: 1000, startDate: '2026-03-01', endDate: '2026-03-31', alertThreshold: 75 }

  it('sums only expenses in the budget category and date range', () => {
    const progress = budgets.calculateBudgetProgress(budget, [
      tx('in-range', { amount: 300 }),
      tx('second', { amount: 200.5, date: '2026-03-31' }),
      tx('income', { amount: 5000, type: 'INCOME' }),
      tx('other-category', { amount: 700, categoryId: 'cat-rent' }),
      tx('before', { amount: 900, date: '2026-02-28' }),
      tx('after', { amount: 900, date: '2026-04-01' }),
    ])
    assert.equal(progress.spent, 500.5)
    assert.equal(progress.remaining, 499.5)
  })
  it('includes both boundary dates', () => {
    const progress = budgets.calculateBudgetProgress(budget, [tx('a', { date: '2026-03-01' }), tx('b', { date: '2026-03-31' })])
    assert.equal(progress.spent, 200)
  })
  it('is unaffected by transfers (a separate collection)', async () => {
    const accounts = [{ id: 'a1', openingBalance: 5000 }, { id: 'a2', openingBalance: 0 }]
    const txs = [tx('t1', { amount: 400, accountId: 'a1' })]
    const before = budgets.calculateBudgetProgress(budget, txs).spent
    const transfers = [{ id: 'tr', fromAccountId: 'a1', toAccountId: 'a2', amount: 3000, date: '2026-03-12' }]
    assert.equal(budgets.calculateBudgetProgress(budget, txs).spent, before)
    const accountsUtil = await h.load('/src/utils/accounts.js')
    assert.equal(accountsUtil.sumBalances(accountsUtil.calculateAccountBalances(accounts, txs, transfers)), 4600)
  })
  it('keeps yearly and monthly budgets independent', () => {
    const yearly = { ...budget, startDate: '2026-01-01', endDate: '2026-12-31' }
    const txs = [tx('m', { amount: 100, date: '2026-03-05' }), tx('j', { amount: 50, date: '2026-07-05' })]
    assert.equal(budgets.calculateBudgetProgress(budget, txs).spent, 100)
    assert.equal(budgets.calculateBudgetProgress(yearly, txs).spent, 150)
  })
  it('filters budgets by selected period', () => {
    const list = [
      { id: '1', period: 'MONTHLY', month: 3, year: 2026 },
      { id: '2', period: 'MONTHLY', month: 4, year: 2026 },
      { id: '3', period: 'YEARLY', month: null, year: 2026 },
      { id: '4', period: 'MONTHLY', month: 3, year: 2025 },
    ]
    const ids = (view) => budgets.filterBudgetsForView(list, view).map((b) => b.id)
    assert.deepEqual(ids({ period: 'MONTHLY', month: 3, year: 2026 }), ['1'])
    assert.deepEqual(ids({ period: 'YEARLY', month: 3, year: 2026 }), ['3'])
  })
})

describe('thresholds and alerts', () => {
  it('maps utilization to status using the configurable threshold', () => {
    assert.equal(budgets.getBudgetStatus(74.9, 75), 'NORMAL')
    assert.equal(budgets.getBudgetStatus(75, 75), 'WARNING')
    assert.equal(budgets.getBudgetStatus(99.9, 75), 'WARNING')
    assert.equal(budgets.getBudgetStatus(100, 75), 'EXCEEDED')
    assert.equal(budgets.getBudgetStatus(60, 50), 'WARNING')
    assert.equal(budgets.getBudgetStatus(60, 90), 'NORMAL')
  })
  it('produces one message per state, including the overspend amount', () => {
    const b = { id: 'b', categoryId: 'cat-food', amount: 1000, startDate: '2026-03-01', endDate: '2026-03-31', alertThreshold: 75 }
    const alertFor = (amount) => budgets.getBudgetAlert(budgets.calculateBudgetProgress(b, [tx('x', { amount })]))
    assert.equal(alertFor(500), null)
    assert.match(alertFor(800), /Approaching budget limit \(80% used\)/)
    assert.equal(alertFor(1000), 'Budget exceeded')
    assert.match(alertFor(1250), /Over budget by .*250/)
  })
  it('summarizes totals, utilization and the over-budget count', () => {
    const mk = (id, categoryId, amount) => ({ id, categoryId, amount, startDate: '2026-03-01', endDate: '2026-03-31', alertThreshold: 75 })
    const list = [
      budgets.calculateBudgetProgress(mk('1', 'cat-food', 1000), [tx('a', { amount: 1200 })]),
      budgets.calculateBudgetProgress(mk('2', 'cat-rent', 1000), [tx('b', { amount: 300, categoryId: 'cat-rent' })]),
    ]
    const summary = budgets.summarizeBudgets(list)
    assert.equal(summary.totalBudget, 2000)
    assert.equal(summary.totalSpent, 1500)
    assert.equal(summary.remaining, 500)
    assert.equal(summary.utilization, 75)
    assert.equal(summary.overCount, 1)
  })
})

describe('persistence and dashboard synchronization', () => {
  it('creates, edits and deletes budgets, and survives a reload', async () => {
    let api = await h.reload()
    h.seedStore('budgets', [])
    api = await h.reload()

    const created = await request(api, 'post', '/budgets', monthlyPayload())
    assert.ok(created.id && created.createdAt && created.updatedAt)
    assert.equal(created.startDate, '2026-03-01')

    api = await h.reload()
    assert.equal((await request(api, 'get', '/budgets')).length, 1)

    await new Promise((resolve) => setTimeout(resolve, 5))
    const edited = await request(api, 'put', `/budgets/${created.id}`, monthlyPayload({ amount: '2500', month: '4' }))
    assert.equal(edited.amount, 2500)
    assert.equal(edited.startDate, '2026-04-01')
    assert.equal(edited.createdAt, created.createdAt)
    assert.ok(edited.updatedAt > created.updatedAt)

    api = await h.reload()
    assert.equal((await request(api, 'get', `/budgets/${created.id}`)).amount, 2500)

    await request(api, 'delete', `/budgets/${created.id}`)
    api = await h.reload()
    assert.deepEqual(await request(api, 'get', '/budgets'), [])
  })

  it('rejects duplicate budget slots in the data layer too', async () => {
    h.seedStore('budgets', [])
    const api = await h.reload()
    await request(api, 'post', '/budgets', monthlyPayload())
    const duplicate = await request(api, 'post', '/budgets', monthlyPayload({ name: 'Again' }))
    assert.equal(duplicate.status, 409)
  })

  it('does not overwrite stored data with seed data', async () => {
    h.seedStore('budgets', [])
    const api = await h.reload()
    assert.deepEqual(await request(api, 'get', '/budgets'), [])
    assert.deepEqual(h.readStore('budgets'), [])
  })

  it('handles invalid stored budgets gracefully', async () => {
    h.seedStore('budgets', [
      { id: 'ok', name: 'Fine', categoryId: 'cat-food', amount: 500, period: 'monthly', month: 3, year: 2026, startDate: 'wrong', endDate: 'wrong', alertThreshold: 500 },
      { id: 'blank-amount', categoryId: 'cat-food', amount: '', period: 'MONTHLY', month: 3, year: 2026 },
      { id: 'bad-month', categoryId: 'cat-food', amount: 5, period: 'MONTHLY', month: 13, year: 2026 },
      { id: 'no-category', amount: 5, period: 'MONTHLY', month: 3, year: 2026 },
      'garbage',
      null,
    ])
    const stored = await request(await h.reload(), 'get', '/budgets')
    assert.deepEqual(stored.map((b) => b.id), ['ok'])
    assert.equal(stored[0].period, 'MONTHLY')
    assert.equal(stored[0].startDate, '2026-03-01')
    assert.equal(stored[0].endDate, '2026-03-31')
    assert.equal(stored[0].alertThreshold, 75)

    h.seedStore('budgets', '{corrupt json')
    assert.ok((await request(await h.reload(), 'get', '/budgets')).length > 0)
  })

  it('updates dashboard budget figures when transactions change', async () => {
    h.seedStore('budgets', [])
    h.seedStore('transactions', [])
    const api = await h.reload()
    await request(api, 'post', '/budgets', monthlyPayload({ amount: '1000' }))
    const overview = async () =>
      dash && budgets.buildMonthlyBudgetOverview(await request(api, 'get', '/budgets'), await request(api, 'get', '/transactions'), '2026-03')

    let o = await overview()
    assert.equal(o.summary.totalBudget, 1000)
    assert.equal(o.summary.totalSpent, 0)
    assert.equal(o.exceeded.length, 0)

    const expense = await request(api, 'post', '/transactions', tx('ignored', { amount: 1300, id: undefined }))
    o = await overview()
    assert.equal(o.summary.totalSpent, 1300)
    assert.equal(o.exceeded.length, 1)
    assert.equal(o.exceeded[0].overspent, 300)

    await request(api, 'put', `/transactions/${expense.id}`, { amount: 400 })
    o = await overview()
    assert.equal(o.summary.totalSpent, 400)
    assert.equal(o.exceeded.length, 0)

    await request(api, 'post', '/transactions', tx('x', { amount: 9999, type: 'INCOME', id: undefined }))
    assert.equal((await overview()).summary.totalSpent, 400)

    await request(api, 'delete', `/transactions/${expense.id}`)
    assert.equal((await overview()).summary.totalSpent, 0)

    const other = await overview()
    const march = budgets.buildMonthlyBudgetOverview(await request(api, 'get', '/budgets'), [], '2026-04')
    assert.equal(march.summary.count, 0)
    assert.equal(other.summary.count, 1)
  })

  it('annotates top spending categories with budget status', () => {
    const items = [{ id: 'cat-food', name: 'Food', value: 900 }, { id: 'cat-rent', name: 'Rent', value: 100 }]
    const b = { id: 'b', categoryId: 'cat-food', amount: 1000, startDate: '2026-03-01', endDate: '2026-03-31', alertThreshold: 75 }
    const progress = [budgets.calculateBudgetProgress(b, [tx('a', { amount: 900 })])]
    const top = budgets.getTopSpending(items, progress)
    assert.equal(top[0].budgetStatus, 'WARNING')
    assert.equal(top[1].budgetStatus, null)
  })
})
