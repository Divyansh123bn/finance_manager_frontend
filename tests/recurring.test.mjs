import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { createHarness } from './helpers.mjs'

const accounts = [
  { id: 'a1', name: 'Main', type: 'BANK', openingBalance: 10000, currency: 'INR', description: '', isActive: true },
  { id: 'a2', name: 'Old', type: 'CASH', openingBalance: 0, currency: 'INR', description: '', isActive: true },
]
const categories = [
  { id: 'rent', name: 'Rent', type: 'EXPENSE' },
  { id: 'util', name: 'Utilities', type: 'EXPENSE' },
  { id: 'salary', name: 'Salary', type: 'INCOME' },
]
const recurringPayload = (over = {}) => ({
  title: 'Rent', description: '', amount: 1000, type: 'EXPENSE', categoryId: 'rent', accountId: 'a1',
  frequency: 'MONTHLY', startDate: '2026-01-15', endDate: null, ...over,
})
const billInput = (over = {}) => ({
  id: 'b1', name: 'Electricity', amount: 2000, categoryId: 'util', accountId: 'a1', dueDate: '2026-03-25', startDate: '2026-03-25',
  frequency: 'ONE_TIME', notes: '', status: 'PENDING', paidDate: null, ...over,
})

let h
before(async () => {
  h = await createHarness()
})
after(() => h.close())
beforeEach(() => {
  h.seedStore('accounts', accounts)
  h.seedStore('categories', categories)
  for (const name of ['transactions', 'recurring', 'bills', 'transfers', 'budgets']) h.seedStore(name, [])
})

// One "app start": all modules share a fresh adapter that reads the same localStorage.
const open = async () => {
  const [svc, proc, pay, rec, accts, billsUtil, reports, budgets, dash] = await h.session(
    '/src/services/index.js', '/src/services/recurringProcessor.js', '/src/services/billPayment.js', '/src/utils/recurrence.js',
    '/src/utils/accounts.js', '/src/utils/bills.js', '/src/utils/reports.js', '/src/utils/budgets.js', '/src/utils/dashboard.js',
  )
  return {
    ...svc, processDueRecurring: proc.processDueRecurring, isDuplicateError: proc.isDuplicateError, payBill: pay.payBill,
    rec, accts, billsUtil, reports, budgets, dash,
  }
}
const addRecurring = async (app, over) => app.recurringService.create(app.rec.buildRecurringRecord(recurringPayload(over)))
const balanceOf = async (app, id = 'a1') =>
  app.accts.calculateAccountBalances(await app.accountService.list(), await app.transactionService.list(), []).get(id).balance

describe('schedule calculation', () => {
  it('computes every frequency from the start date', async () => {
    const { rec } = await open()
    assert.equal(rec.occurrenceDate('2026-01-30', 'DAILY', 3), '2026-02-02')
    assert.equal(rec.occurrenceDate('2026-01-01', 'WEEKLY', 2), '2026-01-15')
    assert.equal(rec.occurrenceDate('2026-01-31', 'MONTHLY', 1), '2026-02-28')
    assert.equal(rec.occurrenceDate('2026-01-31', 'MONTHLY', 2), '2026-03-31') // no drift to the 28th
    assert.equal(rec.occurrenceDate('2026-01-31', 'QUARTERLY', 1), '2026-04-30')
    assert.equal(rec.occurrenceDate('2024-02-29', 'YEARLY', 1), '2025-02-28')
  })
  it('completes a schedule whose next occurrence is past the end date', async () => {
    const { rec } = await open()
    assert.deepEqual(rec.computeSchedule({ startDate: '2026-01-15', endDate: '2026-02-20', frequency: 'MONTHLY' }, '2026-02-15'), { nextDueDate: null, status: 'COMPLETED' })
    assert.deepEqual(rec.computeSchedule({ startDate: '2026-01-15', endDate: null, frequency: 'MONTHLY' }, '2026-02-15'), { nextDueDate: '2026-03-15', status: 'ACTIVE' })
  })
})

describe('recurring transaction generation', () => {
  it('generates each due occurrence once, updates the balance, and advances the schedule', async () => {
    const app = await open()
    const created = await addRecurring(app)
    assert.equal(created.nextDueDate, '2026-01-15')

    assert.deepEqual(await app.processDueRecurring({ today: '2026-03-20' }), { created: 3 })
    const txs = (await app.transactionService.list()).sort((a, b) => a.date.localeCompare(b.date))
    assert.deepEqual(txs.map((t) => t.date), ['2026-01-15', '2026-02-15', '2026-03-15'])
    assert.deepEqual(txs.map((t) => t.sourceKey), ['recurring:' + created.id + ':2026-01-15', 'recurring:' + created.id + ':2026-02-15', 'recurring:' + created.id + ':2026-03-15'])
    assert.ok(txs.every((t) => t.type === 'EXPENSE' && t.amount === 1000 && t.accountId === 'a1' && t.categoryId === 'rent'))

    const updated = await app.recurringService.get(created.id)
    assert.equal(updated.nextDueDate, '2026-04-15')
    assert.equal(updated.lastGeneratedDate, '2026-03-15')
    assert.equal(await balanceOf(app), 7000)
  })

  it('does not duplicate after a refresh or a repeated run', async () => {
    let app = await open()
    await addRecurring(app)
    await app.processDueRecurring({ today: '2026-03-20' })

    app = await open() // app reopened
    assert.deepEqual(await app.processDueRecurring({ today: '2026-03-20' }), { created: 0 })
    assert.deepEqual(await app.processDueRecurring({ today: '2026-03-21' }), { created: 0 })
    assert.equal((await app.transactionService.list()).length, 3)
  })

  it('shares one run between concurrent callers', async () => {
    const app = await open()
    await addRecurring(app)
    const [a, b] = await Promise.all([app.processDueRecurring({ today: '2026-03-20' }), app.processDueRecurring({ today: '2026-03-20' })])
    assert.deepEqual(a, b)
    assert.equal((await app.transactionService.list()).length, 3)
  })

  it('recovers from a crash after the transaction was created but before the schedule advanced', async () => {
    const app = await open()
    const r = await addRecurring(app, { startDate: '2026-03-15' })
    await app.transactionService.create({ title: 'Rent', amount: 1000, type: 'EXPENSE', categoryId: 'rent', accountId: 'a1', date: '2026-03-15', description: '', status: 'completed', sourceKey: `recurring:${r.id}:2026-03-15` })
    assert.deepEqual(await app.processDueRecurring({ today: '2026-03-15' }), { created: 0 })
    assert.equal((await app.transactionService.list()).length, 1)
    assert.equal((await app.recurringService.get(r.id)).nextDueDate, '2026-04-15')
  })

  it('rejects a second transaction with the same occurrence key at the data layer', async () => {
    const app = await open()
    const tx = { title: 'X', amount: 1, type: 'EXPENSE', categoryId: 'rent', accountId: 'a1', date: '2026-01-01', description: '', status: 'completed', sourceKey: 'recurring:r:2026-01-01' }
    await app.transactionService.create(tx)
    await assert.rejects(app.transactionService.create(tx), (error) => app.isDuplicateError(error))
  })

  it('never generates future occurrences', async () => {
    const app = await open()
    await addRecurring(app, { startDate: '2026-04-15' })
    assert.deepEqual(await app.processDueRecurring({ today: '2026-04-14' }), { created: 0 })
    assert.deepEqual(await app.processDueRecurring({ today: '2026-04-15' }), { created: 1 })
  })

  it('stops generating while paused and continues after resume without back-filling the pause', async () => {
    const app = await open()
    const r = await addRecurring(app)
    await app.processDueRecurring({ today: '2026-03-20' })

    await app.recurringService.update(r.id, { status: 'PAUSED' })
    assert.deepEqual(await app.processDueRecurring({ today: '2026-06-20' }), { created: 0 })
    assert.equal((await app.transactionService.list()).length, 3)

    const resume = app.rec.resumeSchedule(await app.recurringService.get(r.id), '2026-06-20')
    assert.equal(resume.nextDueDate, '2026-07-15')
    await app.recurringService.update(r.id, resume)
    assert.deepEqual(await app.processDueRecurring({ today: '2026-06-20' }), { created: 0 })
    assert.deepEqual(await app.processDueRecurring({ today: '2026-07-15' }), { created: 1 })
    assert.equal((await app.transactionService.list()).length, 4)
  })

  it('respects the end date and marks the item completed', async () => {
    const app = await open()
    const r = await addRecurring(app, { endDate: '2026-02-20' })
    assert.deepEqual(await app.processDueRecurring({ today: '2026-12-31' }), { created: 2 })
    const done = await app.recurringService.get(r.id)
    assert.equal(done.status, 'COMPLETED')
    assert.equal(done.nextDueDate, null)
    assert.deepEqual(await app.processDueRecurring({ today: '2027-06-01' }), { created: 0 })
  })

  it('anchors month-end schedules to the start day', async () => {
    const app = await open()
    await addRecurring(app, { startDate: '2026-01-31' })
    await app.processDueRecurring({ today: '2026-03-31' })
    assert.deepEqual((await app.transactionService.list()).map((t) => t.date).sort(), ['2026-01-31', '2026-02-28', '2026-03-31'])
  })

  it('generates recurring income that increases the balance', async () => {
    const app = await open()
    await addRecurring(app, { title: 'Salary', type: 'INCOME', categoryId: 'salary', amount: 5000, startDate: '2026-03-01' })
    await app.processDueRecurring({ today: '2026-03-10' })
    assert.equal(await balanceOf(app), 15000)
  })

  it('skips items whose account is archived', async () => {
    const app = await open()
    const r = await addRecurring(app, { accountId: 'a2' })
    await app.accountService.update('a2', { isActive: false })
    assert.deepEqual(await app.processDueRecurring({ today: '2026-03-20' }), { created: 0 })
    assert.equal((await app.recurringService.get(r.id)).nextDueDate, '2026-01-15')
  })

  it('drops invalid stored recurring items and keeps valid ones', async () => {
    h.seedStore('recurring', [
      { id: 'ok', title: 'Fine', amount: 5, type: 'expense', categoryId: 'rent', accountId: 'a1', frequency: 'monthly', startDate: '2026-01-01', nextDueDate: '2026-02-01', status: 'ACTIVE' },
      { id: 'bad-amount', title: 'x', amount: '', type: 'EXPENSE', categoryId: 'rent', accountId: 'a1', frequency: 'MONTHLY', startDate: '2026-01-01' },
      { id: 'bad-date', title: 'x', amount: 5, type: 'EXPENSE', categoryId: 'rent', accountId: 'a1', frequency: 'MONTHLY', startDate: 'soon' },
      { id: 'bad-freq', title: 'x', amount: 5, type: 'EXPENSE', categoryId: 'rent', accountId: 'a1', frequency: 'HOURLY', startDate: '2026-01-01' },
      'junk',
    ])
    const app = await open()
    const list = await app.recurringService.list()
    assert.deepEqual(list.map((r) => r.id), ['ok'])
    assert.equal(list[0].type, 'EXPENSE')
    assert.equal(list[0].frequency, 'MONTHLY')
  })
})

describe('bills', () => {
  it('derives status from the due date', async () => {
    const { billsUtil } = await open()
    const status = (dueDate, extra) => billsUtil.getBillStatus({ dueDate, status: 'PENDING', ...extra }, '2026-03-20')
    assert.equal(status('2026-03-19'), 'OVERDUE')
    assert.equal(status('2026-03-20'), 'DUE_SOON')
    assert.equal(status('2026-03-27'), 'DUE_SOON')
    assert.equal(status('2026-03-28'), 'UPCOMING')
    assert.equal(status('2026-03-01', { status: 'PAID' }), 'PAID')
  })

  it('marks a one-time bill paid: creates one expense, reduces the balance, no duplicates', async () => {
    let app = await open()
    const bill = await app.billService.create(billInput())
    await app.payBill(bill, { today: '2026-03-22' })

    const txs = await app.transactionService.list()
    assert.equal(txs.length, 1)
    assert.deepEqual([txs[0].type, txs[0].amount, txs[0].date, txs[0].sourceKey], ['EXPENSE', 2000, '2026-03-22', `bill:${bill.id}:2026-03-25`])
    const paid = await app.billService.get(bill.id)
    assert.deepEqual([paid.status, paid.paidDate], ['PAID', '2026-03-22'])
    assert.equal(await balanceOf(app), 8000)

    await app.payBill(bill, { today: '2026-03-22' }).catch(() => {}) // stale copy still marked pending
    await assert.rejects(app.payBill(paid, { today: '2026-03-22' }), /already paid/)
    app = await open() // refresh
    assert.equal((await app.transactionService.list()).length, 1)
    assert.equal(await balanceOf(app), 8000)
  })

  it('advances a recurring bill and pays each cycle exactly once', async () => {
    const app = await open()
    const bill = await app.billService.create(billInput({ id: 'b2', name: 'Internet', frequency: 'MONTHLY', dueDate: '2026-03-31', startDate: '2026-03-31', amount: 500 }))
    await app.payBill(bill, { today: '2026-03-30' })
    assert.equal((await app.billService.get(bill.id)).dueDate, '2026-04-30')
    assert.equal((await app.billService.get(bill.id)).status, 'PENDING')

    await app.payBill(bill, { today: '2026-03-30' }) // stale: same cycle, key already used
    assert.equal((await app.transactionService.list()).length, 1)

    await app.payBill(await app.billService.get(bill.id), { today: '2026-04-30' })
    const keys = (await app.transactionService.list()).map((t) => t.sourceKey).sort()
    assert.deepEqual(keys, [`bill:${bill.id}:2026-03-31`, `bill:${bill.id}:2026-04-30`])
    assert.equal((await app.billService.get(bill.id)).dueDate, '2026-05-31')
  })

  it('refuses to pay from an archived account', async () => {
    const app = await open()
    const bill = await app.billService.create(billInput({ accountId: 'a2' }))
    await app.accountService.update('a2', { isActive: false })
    await assert.rejects(app.payBill(bill, { today: '2026-03-22' }), /archived/)
    assert.equal((await app.transactionService.list()).length, 0)
  })

  it('summarizes bills, filters by status and month', async () => {
    const app = await open()
    const bills = [
      billInput({ id: 'o', name: 'Overdue', amount: 500, dueDate: '2026-03-10' }),
      billInput({ id: 's', name: 'Soon', amount: 1000, dueDate: '2026-03-25' }),
      billInput({ id: 'u', name: 'Later', amount: 2000, dueDate: '2026-04-15' }),
      billInput({ id: 'p', name: 'Done', amount: 300, dueDate: '2026-03-05', status: 'PAID', paidDate: '2026-03-05' }),
    ]
    const payments = [{ id: 'pt', title: 'Done', amount: 700, date: '2026-03-05', sourceKey: 'bill:p:2026-03-05' }]
    const overview = app.billsUtil.buildBillsOverview(bills, [...payments, { id: 'x', title: 'Other', amount: 99, date: '2026-03-06' }], '2026-03-20')
    assert.deepEqual(overview.summary, {
      upcomingTotal: 3000, upcomingCount: 2, overdueTotal: 500, overdueCount: 1,
      dueThisMonthTotal: 1500, dueThisMonthCount: 2, paidThisMonth: 700,
    })
    assert.deepEqual(overview.nextSevenDays.map((b) => b.id), ['s'])
    assert.deepEqual(overview.recentPaid.map((p) => p.id), ['pt'])
    assert.deepEqual(app.billsUtil.filterBills(overview.all, { status: 'OVERDUE' }).map((b) => b.id), ['o'])
    assert.deepEqual(app.billsUtil.filterBills(overview.all, { month: '2026-04' }).map((b) => b.id), ['u'])
  })
})

describe('no double counting; dashboard and reports stay consistent', () => {
  it('counts each generated transaction and bill payment exactly once everywhere', async () => {
    let app = await open()
    await addRecurring(app) // Jan 15, Feb 15, Mar 15 -> 3 x 1000
    const electricity = await app.billService.create(billInput({ dueDate: '2026-03-25' }))
    await app.billService.create(billInput({ id: 'unpaid', name: 'Not yet paid', amount: 9999, dueDate: '2026-03-28' }))
    await app.processDueRecurring({ today: '2026-03-20' })
    await app.payBill(await app.billService.get(electricity.id), { today: '2026-03-22' })

    app = await open() // refresh, then process again
    await app.processDueRecurring({ today: '2026-03-22' })

    const [transactions, accountsList, transfers, budgetsList, cats] = await Promise.all([
      app.transactionService.list(), app.accountService.list(), app.transferService.list(), app.budgetService.list(), app.categoryService.list(),
    ])
    assert.equal(transactions.length, 4)

    const range = app.reports.resolveDateRange({ preset: 'CURRENT_YEAR' }, new Date(2026, 2, 22))
    const report = app.reports.buildReport({ transactions, accounts: accountsList, categories: cats, transfers, budgets: budgetsList, range, now: new Date(2026, 2, 22) })
    assert.equal(report.overview.expenses, 5000) // 3 x 1000 rent + 2000 bill; unpaid 9999 bill and future occurrences excluded
    assert.equal(app.dash.monthTotals(transactions, '2026-03').expenses, 3000) // Mar rent + bill
    assert.equal(report.accounts.rows.find((r) => r.id === 'a1').balance, 10000 - 5000)
    assert.equal(report.accounts.rows.find((r) => r.id === 'a1').expenses, 5000)

    const budget = { id: 'bd', categoryId: 'rent', amount: 5000, startDate: '2026-01-01', endDate: '2026-03-31', alertThreshold: 75 }
    assert.equal(app.budgets.calculateBudgetProgress(budget, transactions).spent, 3000)
  })
})
