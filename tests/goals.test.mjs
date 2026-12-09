import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { createHarness } from './helpers.mjs'

const TODAY = '2026-03-20'
let h
before(async () => {
  h = await createHarness()
})
after(() => h.close())
const open = async () => {
  const [goals, accts, dash, reports, model] = await h.session(
    '/src/utils/goals.js', '/src/utils/accounts.js', '/src/utils/dashboard.js', '/src/utils/reports.js', '/src/models/goal.js',
  )
  return { g: goals, accts, dash, reports, model }
}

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
