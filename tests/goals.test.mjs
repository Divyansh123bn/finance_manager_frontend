import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { createHarness } from './helpers.mjs'

const TODAY = '2026-03-20'
const accounts = [
  { id: 'a1', name: 'Main', type: 'BANK', openingBalance: 10000, currency: 'INR', description: '', isActive: true },
  { id: 'a2', name: 'Savings', type: 'BANK', openingBalance: 500, currency: 'INR', description: '', isActive: true },
]
const goalPayload = (over = {}) => ({
  name: 'Laptop', description: '', targetAmount: 1000, targetDate: '2026-09-30', category: 'ELECTRONICS', priority: 'MEDIUM', accountId: null, ...over,
})
const entry = (type, amount, date = TODAY, over = {}) => ({ type, amount, date, accountId: null, notes: '', ...over })

let h
before(async () => {
  h = await createHarness()
})
after(() => h.close())
beforeEach(() => {
  h.seedStore('accounts', accounts)
  h.seedStore('categories', [{ id: 'food', name: 'Food', type: 'EXPENSE' }, { id: 'sal', name: 'Salary', type: 'INCOME' }])
  for (const name of ['transactions', 'transfers', 'goals', 'contributions', 'budgets', 'recurring', 'bills']) h.seedStore(name, [])
})

// One "app start": every module shares a fresh adapter that reads the same localStorage.
const open = async () => {
  const [svc, actions, goals, accts, dash, reports, model] = await h.session(
    '/src/services/index.js', '/src/services/goalActions.js', '/src/utils/goals.js', '/src/utils/accounts.js',
    '/src/utils/dashboard.js', '/src/utils/reports.js', '/src/models/goal.js',
  )
  const app = { ...svc, ...actions, g: goals, accts, dash, reports, model }
  app.load = async () => {
    const [goalList, entries, accountList, transactions, transfers] = await Promise.all([
      app.goalService.list(), app.contributionService.list(), app.accountService.list(), app.transactionService.list(), app.transferService.list(),
    ])
    return { goalList, entries, accountList, transactions, transfers }
  }
  app.balance = async (id = 'a1') => {
    const d = await app.load()
    return accts.calculateAccountBalances(d.accountList, d.transactions, d.transfers, { goalEntries: d.entries }).get(id).balance
  }
  app.saved = async (goalId) => goals.getSavedAmount(goals.entriesForGoal((await app.load()).entries, goalId))
  return app
}

describe('goal creation and progress', () => {
  it('creates a goal with a starting amount recorded as a contribution', async () => {
    const app = await open()
    const goal = await app.createGoal(goalPayload(), 250, { today: TODAY })
    assert.equal(goal.status, 'ACTIVE')
    assert.equal(await app.saved(goal.id), 250)
    const { entries } = await app.load()
    assert.equal(entries.length, 1)
    assert.equal(entries[0].accountId, null)
    const p = app.g.calculateGoalProgress(goal, entries, TODAY)
    assert.equal(p.percent, 25)
    assert.equal(p.remaining, 750)
  })

  it('validates goal fields', async () => {
    const { model } = await open()
    const values = { ...model.getEmptyGoalValues(), name: 'X', targetAmount: '100', targetDate: '2026-09-01' }
    assert.deepEqual(model.validateGoal(values, { isNew: true, today: TODAY }), {})
    assert.ok(model.validateGoal({ ...values, name: '' }, { isNew: true, today: TODAY }).name)
    assert.ok(model.validateGoal({ ...values, targetAmount: '0' }, { isNew: true, today: TODAY }).targetAmount)
    assert.ok(model.validateGoal({ ...values, targetDate: '2026-03-20' }, { isNew: true, today: TODAY }).targetDate)
    assert.ok(model.validateGoal({ ...values, currentAmount: '500' }, { isNew: true, today: TODAY }).currentAmount)
    assert.ok(model.validateContribution({ amount: '0', date: TODAY, notes: '' }, TODAY).amount)
    assert.ok(model.validateContribution({ amount: '5', date: '2026-12-01', notes: '' }, TODAY).date)
  })

  it('auto-completes a goal when contributions reach the target', async () => {
    const app = await open()
    const goal = await app.createGoal(goalPayload({ targetAmount: 500 }), 0, { today: TODAY })
    await app.saveEntry(goal.id, entry('CONTRIBUTION', 300), { requestId: 'r1', today: TODAY })
    assert.equal((await app.goalService.get(goal.id)).status, 'ACTIVE')
    await app.saveEntry(goal.id, entry('CONTRIBUTION', 200), { requestId: 'r2', today: TODAY })
    const done = await app.goalService.get(goal.id)
    assert.deepEqual([done.status, done.completedDate], ['COMPLETED', TODAY])
  })
})

describe('contributions and withdrawals', () => {
  it('withdraws part of the saved amount and rejects withdrawals above it', async () => {
    const app = await open()
    const goal = await app.createGoal(goalPayload(), 400, { today: TODAY })
    await app.saveEntry(goal.id, entry('WITHDRAWAL', 150), { requestId: 'w1', today: TODAY })
    assert.equal(await app.saved(goal.id), 250)
    await assert.rejects(app.saveEntry(goal.id, entry('WITHDRAWAL', 251), { requestId: 'w2', today: TODAY }), /exceed the amount saved/)
    assert.equal(await app.saved(goal.id), 250)
    assert.equal((await app.load()).entries.length, 2)
  })

  it('records a repeated submit (same requestId) only once', async () => {
    const app = await open()
    const goal = await app.createGoal(goalPayload(), 0, { today: TODAY })
    await Promise.all([1, 2].map(() => app.saveEntry(goal.id, entry('CONTRIBUTION', 100), { requestId: 'same', today: TODAY })))
    await app.saveEntry(goal.id, entry('CONTRIBUTION', 100), { requestId: 'same', today: TODAY })
    assert.equal(await app.saved(goal.id), 100)
  })

  it('moves money in and out of a linked account exactly once, without creating transactions', async () => {
    const app = await open()
    const goal = await app.createGoal(goalPayload({ accountId: 'a1' }), 0, { today: TODAY })
    await app.saveEntry(goal.id, entry('CONTRIBUTION', 600, TODAY, { accountId: 'a1' }), { requestId: 'c1', today: TODAY })
    assert.equal(await app.balance('a1'), 9400)
    await app.saveEntry(goal.id, entry('WITHDRAWAL', 200, TODAY, { accountId: 'a2' }), { requestId: 'w1', today: TODAY })
    assert.equal(await app.balance('a1'), 9400)
    assert.equal(await app.balance('a2'), 700) // withdrawal paid into a different account
    assert.equal((await app.transactionService.list()).length, 0)
    assert.equal((await app.transferService.list()).length, 0)
  })

  it('rejects a contribution the account cannot cover, and archived accounts', async () => {
    const app = await open()
    const goal = await app.createGoal(goalPayload(), 0, { today: TODAY })
    await assert.rejects(app.saveEntry(goal.id, entry('CONTRIBUTION', 20000, TODAY, { accountId: 'a1' }), { requestId: 'x', today: TODAY }), /enough balance/)
    await app.accountService.update('a2', { isActive: false })
    await assert.rejects(app.saveEntry(goal.id, entry('CONTRIBUTION', 10, TODAY, { accountId: 'a2' }), { requestId: 'y', today: TODAY }), /active account/)
    assert.equal((await app.load()).entries.length, 0)
  })

  it('keeps balances right when editing and deleting entries', async () => {
    const app = await open()
    const goal = await app.createGoal(goalPayload(), 0, { today: TODAY })
    await app.saveEntry(goal.id, entry('CONTRIBUTION', 500, '2026-03-01', { accountId: 'a1' }), { requestId: 'c1', today: TODAY })
    await app.saveEntry(goal.id, entry('WITHDRAWAL', 300, '2026-03-10', { accountId: 'a1' }), { requestId: 'w1', today: TODAY })
    assert.deepEqual([await app.saved(goal.id), await app.balance('a1')], [200, 9800])

    const [contribution, withdrawal] = (await app.load()).entries.sort((a, b) => a.date.localeCompare(b.date))
    await app.saveEntry(goal.id, entry('CONTRIBUTION', 700, '2026-03-01', { accountId: 'a1' }), { existing: contribution, today: TODAY })
    assert.deepEqual([await app.saved(goal.id), await app.balance('a1')], [400, 9600])

    // would leave the later withdrawal uncovered
    await assert.rejects(app.saveEntry(goal.id, entry('CONTRIBUTION', 200, '2026-03-01', { accountId: 'a1' }), { existing: contribution, today: TODAY }), /exceed the amount saved/)
    await assert.rejects(app.removeEntry(contribution.id), /exceed the amount saved/)
    assert.deepEqual([await app.saved(goal.id), await app.balance('a1')], [400, 9600])

    await app.removeEntry(withdrawal.id)
    assert.deepEqual([await app.saved(goal.id), await app.balance('a1')], [700, 9300])
    await app.removeEntry(contribution.id)
    assert.deepEqual([await app.saved(goal.id), await app.balance('a1')], [0, 10000])
  })

  it('rejects a backdated withdrawal that predates the money', async () => {
    const app = await open()
    const goal = await app.createGoal(goalPayload(), 0, { today: TODAY })
    await app.saveEntry(goal.id, entry('CONTRIBUTION', 500, '2026-03-10'), { requestId: 'c', today: TODAY })
    await assert.rejects(app.saveEntry(goal.id, entry('WITHDRAWAL', 100, '2026-03-01'), { requestId: 'w', today: TODAY }), /exceed the amount saved/)
    await app.saveEntry(goal.id, entry('WITHDRAWAL', 100, '2026-03-10'), { requestId: 'w2', today: TODAY })
  })
})

describe('goal status rules', () => {
  it('blocks contributions to paused and completed goals, but allows withdrawals', async () => {
    const app = await open()
    const goal = await app.createGoal(goalPayload(), 300, { today: TODAY })
    await app.setGoalStatus(goal.id, 'PAUSED', { today: TODAY })
    await assert.rejects(app.saveEntry(goal.id, entry('CONTRIBUTION', 50), { requestId: 'a', today: TODAY }), /Resume/)
    await app.saveEntry(goal.id, entry('WITHDRAWAL', 50), { requestId: 'b', today: TODAY })
    await app.setGoalStatus(goal.id, 'ACTIVE', { today: TODAY })
    await app.saveEntry(goal.id, entry('CONTRIBUTION', 50), { requestId: 'c', today: TODAY })

    await app.setGoalStatus(goal.id, 'COMPLETED', { today: TODAY })
    await assert.rejects(app.saveEntry(goal.id, entry('CONTRIBUTION', 50), { requestId: 'd', today: TODAY }), /Reopen/)
    await assert.rejects(app.setGoalStatus(goal.id, 'PAUSED', { today: TODAY }), /cannot be set/)
    await app.setGoalStatus(goal.id, 'ACTIVE', { today: TODAY }) // reopen
    assert.equal((await app.goalService.get(goal.id)).completedDate, null)
  })

  it('refuses to delete a goal that still has contributions, and refunds linked accounts when removed', async () => {
    const app = await open()
    const goal = await app.createGoal(goalPayload(), 0, { today: TODAY })
    await app.saveEntry(goal.id, entry('CONTRIBUTION', 800, TODAY, { accountId: 'a1' }), { requestId: 'c', today: TODAY })
    assert.equal(await app.balance('a1'), 9200)
    await assert.rejects(app.goalService.remove(goal.id), (e) => e.response?.status === 409)

    await app.removeGoal(goal.id)
    assert.equal((await app.load()).goalList.length, 0)
    assert.equal(await app.balance('a1'), 10000)
  })
})

describe('health, estimates and insights', () => {
  const goal = (over = {}) => ({ id: 'g', targetAmount: 1200, targetDate: '2026-09-20', status: 'ACTIVE', priority: 'MEDIUM', createdAt: '2026-01-01T00:00:00.000Z', name: 'G', ...over })
  const contribs = (...rows) => rows.map(([date, amount], i) => ({ id: `e${i}`, goalId: 'g', type: 'CONTRIBUTION', amount, date, createdAt: `${date}T00:00:00.000Z` }))

  it('never says on track without enough recent history', async () => {
    const { g } = await open()
    assert.equal(g.calculateGoalProgress(goal(), [], TODAY).health, 'INSUFFICIENT_DATA')
    assert.equal(g.calculateGoalProgress(goal(), contribs(['2026-03-10', 900]), TODAY).health, 'INSUFFICIENT_DATA')
    assert.equal(g.calculateGoalProgress(goal(), contribs(['2025-10-01', 100], ['2025-11-01', 100]), TODAY).health, 'INSUFFICIENT_DATA') // too old
  })

  it('estimates completion from recent contributions and classifies on track / at risk', async () => {
    const { g } = await open()
    const fast = g.calculateGoalProgress(goal(), contribs(['2026-02-01', 150], ['2026-03-01', 150], ['2026-03-15', 150]), TODAY)
    assert.equal(fast.saved, 450)
    assert.equal(fast.recentMonthlyRate, 150) // 450 over the 3-month window
    assert.equal(fast.estimatedCompletion, '2026-08-20') // 750 remaining at 150/month = 5 months
    assert.equal(fast.health, 'ON_TRACK')

    const slow = g.calculateGoalProgress(goal({ targetAmount: 5000 }), contribs(['2026-02-01', 50], ['2026-03-01', 50]), TODAY)
    assert.equal(slow.health, 'AT_RISK')
    assert.ok(slow.requiredMonthly > slow.recentMonthlyRate)
  })

  it('reports paused, completed and overdue goals correctly', async () => {
    const { g } = await open()
    assert.equal(g.calculateGoalProgress(goal({ status: 'PAUSED' }), [], TODAY).health, 'PAUSED')
    assert.equal(g.calculateGoalProgress(goal({ status: 'COMPLETED' }), [], TODAY).health, 'COMPLETED')
    assert.equal(g.calculateGoalProgress(goal({ targetDate: '2026-03-01' }), [], TODAY).health, 'AT_RISK')
  })

  it('computes the required monthly amount', async () => {
    const { g } = await open()
    const p = g.calculateGoalProgress(goal({ targetAmount: 1000, targetDate: '2026-09-20' }), contribs(['2026-03-01', 400]), TODAY)
    assert.equal(p.remaining, 600)
    assert.ok(Math.abs(p.requiredMonthly - 600 / (184 / 30.4375)) < 0.01) // 184 days to go
    assert.equal(g.calculateGoalProgress(goal({ targetDate: '2026-03-01' }), contribs(['2026-01-01', 400]), TODAY).requiredMonthly, 800) // overdue: all of it
  })

  it('summarizes, ranks, filters, sorts and trends', async () => {
    const { g } = await open()
    const a = goal({ id: 'a', name: 'Alpha', targetAmount: 1000, priority: 'LOW', targetDate: '2026-12-01' })
    const b = goal({ id: 'b', name: 'Beta', targetAmount: 1000, priority: 'HIGH', targetDate: '2026-06-01' })
    const c = goal({ id: 'c', name: 'Gamma', targetAmount: 500, status: 'COMPLETED' })
    const p = goal({ id: 'p', name: 'Paused', targetAmount: 800, status: 'PAUSED' })
    const entries = [
      { id: '1', goalId: 'a', type: 'CONTRIBUTION', amount: 800, date: '2026-03-01', createdAt: '' },
      { id: '2', goalId: 'b', type: 'CONTRIBUTION', amount: 200, date: '2026-03-02', createdAt: '' },
      { id: '3', goalId: 'c', type: 'CONTRIBUTION', amount: 500, date: '2026-02-02', createdAt: '' },
      { id: '4', goalId: 'p', type: 'CONTRIBUTION', amount: 100, date: '2026-01-02', createdAt: '' },
      { id: '5', goalId: 'b', type: 'WITHDRAWAL', amount: 50, date: '2026-03-05', createdAt: '' },
    ]
    const list = g.buildGoalProgress([a, b, c, p], entries, TODAY)
    assert.deepEqual(g.summarizeGoals(list), { activeCount: 2, completedCount: 1, totalTarget: 2000, totalSaved: 950, totalRemaining: 1050, totalAllocated: 1550 })
    assert.deepEqual(g.buildGoalInsights(list).closest.map((x) => x.goal.id), ['a', 'b'])
    assert.deepEqual(g.buildGoalInsights(list).completed.map((x) => x.goal.id), ['c'])
    assert.deepEqual(g.filterGoals(list, { sort: 'priority' }).map((x) => x.goal.id), ['b', 'c', 'p', 'a'])
    assert.deepEqual(g.filterGoals(list, { status: 'PAUSED' }).map((x) => x.goal.id), ['p'])
    assert.deepEqual(g.filterGoals(list, { search: 'alp' }).map((x) => x.goal.id), ['a'])
    const trend = g.buildContributionTrend(entries, new Date(2026, 2, 20), 3)
    assert.deepEqual(trend.map((t) => [t.key, t.contributed, t.withdrawn]), [['2026-01', 100, 0], ['2026-02', 500, 0], ['2026-03', 1000, 50]])
  })
})

describe('double counting, consistency and persistence', () => {
  it('does not change income, expenses, budgets or report totals', async () => {
    const app = await open()
    await app.transactionService.create({ title: 'Lunch', amount: 300, type: 'EXPENSE', categoryId: 'food', accountId: 'a1', date: '2026-03-10', description: '', status: 'completed' })
    const goal = await app.createGoal(goalPayload({ accountId: 'a1' }), 0, { today: TODAY })

    const snapshot = async () => {
      const d = await app.load()
      const range = app.reports.resolveDateRange({ preset: 'CURRENT_YEAR' }, new Date(2026, 2, 20))
      const report = app.reports.buildReport({ transactions: d.transactions, accounts: d.accountList, categories: await app.categoryService.list(), transfers: d.transfers, budgets: [], goalEntries: d.entries, range, now: new Date(2026, 2, 20) })
      const summary = app.dash.buildSummary(d.transactions, d.accountList, d.transfers, '2026-03', d.entries)
      return { report, summary }
    }
    const before = await snapshot()
    await app.saveEntry(goal.id, entry('CONTRIBUTION', 2000, TODAY, { accountId: 'a1' }), { requestId: 'c', today: TODAY })
    const after = await snapshot()

    assert.deepEqual(after.report.overview, before.report.overview) // income / expenses / net unchanged
    assert.deepEqual(after.report.breakdown, before.report.breakdown)
    for (const key of ['income', 'expenses', 'savings']) assert.equal(after.summary[key].value, before.summary[key].value)
    const row = (r) => r.accounts.rows.find((x) => x.id === 'a1')
    assert.equal(row(after.report).expenses, row(before.report).expenses) // not an account expense
    assert.equal(row(after.report).balance, row(before.report).balance - 2000) // but the balance reflects it
    assert.equal(after.summary.balance.value, before.summary.balance.value - 2000)
  })

  it('survives an app restart without duplicating or losing data', async () => {
    let app = await open()
    const goal = await app.createGoal(goalPayload({ accountId: 'a1' }), 100, { today: TODAY })
    await app.saveEntry(goal.id, entry('CONTRIBUTION', 400, TODAY, { accountId: 'a1' }), { requestId: 'c', today: TODAY })
    app = await open()
    assert.equal((await app.load()).entries.length, 2)
    assert.equal(await app.saved(goal.id), 500)
    assert.equal(await app.balance('a1'), 9600)
    await app.saveEntry(goal.id, entry('CONTRIBUTION', 400, TODAY, { accountId: 'a1' }), { requestId: 'c', today: TODAY }) // retry after reload
    assert.equal(await app.saved(goal.id), 500)
  })

  it('drops invalid stored goals and entries and keeps valid ones', async () => {
    h.seedStore('goals', [
      { id: 'ok', name: 'Fine', targetAmount: 100, targetDate: '2026-12-01', category: 'vacation', priority: 'high', status: 'active' },
      { id: 'no-target', name: 'x', targetAmount: '', targetDate: '2026-12-01' },
      { id: 'bad-date', name: 'x', targetAmount: 5, targetDate: 'later' },
      'junk',
    ])
    h.seedStore('contributions', [
      { id: 'c1', goalId: 'ok', type: 'contribution', amount: 10, date: '2026-03-01' },
      { id: 'c2', goalId: 'ok', type: 'CONTRIBUTION', amount: 0, date: '2026-03-01' },
      { id: 'c3', goalId: 'ok', type: 'SPEND', amount: 5, date: '2026-03-01' },
      { id: 'c4', type: 'CONTRIBUTION', amount: 5, date: '2026-03-01' },
    ])
    const app = await open()
    const { goalList, entries } = await app.load()
    assert.deepEqual(goalList.map((x) => [x.id, x.category, x.priority, x.status]), [['ok', 'VACATION', 'HIGH', 'ACTIVE']])
    assert.deepEqual(entries.map((x) => [x.id, x.type]), [['c1', 'CONTRIBUTION']])
  })

  it('seeds sample goals on a fresh install without disturbing the old empty collection', async () => {
    h.store.clear()
    const app = await open()
    const { goalList, entries } = await app.load()
    assert.equal(goalList.length, 3)
    assert.equal(entries.length, 6)
    h.seedStore('goals', [])
    assert.equal((await (await open()).load()).goalList.length, 0) // existing empty data is kept
  })
})
