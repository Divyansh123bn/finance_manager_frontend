import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { createHarness } from './helpers.mjs'

const KEY = 'finance-manager:v1:settings'
const accounts = [{ id: 'a1', name: 'Main', type: 'BANK', openingBalance: 100, currency: 'INR', description: '', isActive: true }]
const categories = [{ id: 'food', name: 'Food', type: 'EXPENSE', color: '#f00' }]
const tx = { id: 't1', title: 'Lunch', amount: 250.5, type: 'EXPENSE', categoryId: 'food', accountId: 'a1', date: '2026-03-10', description: '', status: 'completed' }

let h
before(async () => {
  h = await createHarness()
})
after(() => h.close())
beforeEach(() => {
  h.store.clear()
  h.seedStore('accounts', accounts)
  h.seedStore('categories', categories)
  h.seedStore('transactions', [tx])
  for (const name of ['transfers', 'budgets', 'recurring', 'bills', 'goals', 'contributions']) h.seedStore(name, [])
})

const open = async () => {
  const [model, store, theme, finance, dm, svc] = await h.session(
    '/src/settings/settingsModel.js', '/src/settings/settingsStore.js', '/src/settings/theme.js',
    '/src/utils/finance.js', '/src/mock/dataManager.js', '/src/services/index.js',
  )
  return { model, store, theme, finance, dm, svc }
}
const snapshot = () => JSON.stringify([...h.store.entries()].filter(([k]) => k !== KEY).sort())

describe('settings model and store', () => {
  it('falls back to defaults for missing, corrupt or invalid values', async () => {
    const { model } = await open()
    assert.deepEqual(model.normalizeSettings(null), model.DEFAULT_SETTINGS)
    assert.deepEqual(model.normalizeSettings('junk'), model.DEFAULT_SETTINGS)
    const partial = model.normalizeSettings({
      appearance: { theme: 'purple' }, regional: { currency: 'USD', dateFormat: 'bad', weekStartsOn: 5 },
      notifications: { billReminders: false, goalReminders: 'yes' }, preferences: { landingPage: '/nope', density: 'compact' },
    })
    assert.equal(partial.appearance.theme, 'system')
    assert.deepEqual(partial.regional, { currency: 'USD', dateFormat: 'DD/MM/YYYY', weekStartsOn: 1 })
    assert.equal(partial.notifications.billReminders, false)
    assert.equal(partial.notifications.goalReminders, true)
    assert.deepEqual([partial.preferences.landingPage, partial.preferences.density], ['/', 'compact'])

    h.store.set(KEY, '{broken')
    assert.deepEqual((await open()).store.getSettings(), model.DEFAULT_SETTINGS)
  })

  it('persists updates across an app restart', async () => {
    let app = await open()
    app.store.updateSettings('profile', { fullName: 'Asha Rao', email: 'asha@example.com' })
    app.store.updateSettings('appearance', { theme: 'dark' })
    app.store.updateSettings('notifications', { overdueBills: false })
    app = await open()
    const s = app.store.getSettings()
    assert.deepEqual([s.profile.fullName, s.appearance.theme, s.notifications.overdueBills], ['Asha Rao', 'dark', false])
    assert.equal(s.notifications.billReminders, true) // untouched values keep their defaults
  })

  it('notifies subscribers and returns a stable snapshot between changes', async () => {
    const { store } = await open()
    let calls = 0
    const unsubscribe = store.subscribe(() => (calls += 1))
    const first = store.getSettings()
    assert.equal(store.getSettings(), first)
    store.updateSettings('preferences', { density: 'compact' })
    assert.equal(calls, 1)
    assert.notEqual(store.getSettings(), first)
    unsubscribe()
    store.updateSettings('preferences', { density: 'comfortable' })
    assert.equal(calls, 1)
  })

  it('validates profile fields', async () => {
    const { model } = await open()
    const ok = { fullName: 'Asha Rao', email: 'asha@example.com', phone: '+91 98765 43210', avatarUrl: 'https://example.com/a.png' }
    assert.deepEqual(model.validateProfile(ok), {})
    assert.deepEqual(model.validateProfile({ ...ok, email: '', phone: '', avatarUrl: '' }), {})
    assert.ok(model.validateProfile({ ...ok, fullName: ' ' }).fullName)
    assert.ok(model.validateProfile({ ...ok, email: 'nope' }).email)
    assert.ok(model.validateProfile({ ...ok, phone: '12' }).phone)
    assert.ok(model.validateProfile({ ...ok, phone: 'abc-defg-hij' }).phone)
    assert.ok(model.validateProfile({ ...ok, avatarUrl: 'javascript:alert(1)' }).avatarUrl)
    assert.equal(model.getInitials('asha rao kumar'), 'AR')
    assert.equal(model.getInitials(''), 'FM')
  })
})

describe('theme', () => {
  const env = (prefersDark) => {
    const listeners = new Set()
    const query = {
      matches: prefersDark,
      addEventListener: (_, fn) => listeners.add(fn),
      removeEventListener: (_, fn) => listeners.delete(fn),
    }
    return { root: { dataset: {} }, matchMedia: () => query, query, listeners, setDark(value) { query.matches = value; listeners.forEach((fn) => fn()) } }
  }

  it('applies light and dark explicitly, ignoring the system', async () => {
    const { theme } = await open()
    const e = env(true)
    theme.watchTheme('light', e)
    assert.equal(e.root.dataset.theme, 'light')
    theme.watchTheme('dark', env(false))
    const d = env(false)
    theme.watchTheme('dark', d)
    assert.equal(d.root.dataset.theme, 'dark')
    assert.equal(e.listeners.size, 0)
  })

  it('follows operating-system changes while "system" is selected, and stops when cleaned up', async () => {
    const { theme } = await open()
    const e = env(false)
    const resolved = []
    const stop = theme.watchTheme('system', { ...e, onResolve: (r) => resolved.push(r) })
    assert.equal(e.root.dataset.theme, 'light')
    e.setDark(true)
    assert.equal(e.root.dataset.theme, 'dark')
    e.setDark(false)
    assert.deepEqual(resolved, ['light', 'dark', 'light'])
    stop()
    e.setDark(true)
    assert.equal(e.root.dataset.theme, 'light')
  })
})

describe('regional formatting', () => {
  it('formats currency by the display currency without changing the value', async () => {
    const { finance, store } = await open()
    const amount = 123456.5
    assert.equal(finance.formatCurrency(amount), '₹1,23,456.50') // INR default, Indian grouping
    store.updateSettings('regional', { currency: 'USD' })
    assert.equal(finance.formatCurrency(amount), '$123,456.50')
    store.updateSettings('regional', { currency: 'EUR' })
    assert.match(finance.formatCurrency(amount), /^€123,456\.50$/)
    store.updateSettings('regional', { currency: 'JPY' })
    assert.match(finance.formatCurrency(1234), /1,234/)
    assert.equal(finance.currencyCode(), 'JPY')
    assert.equal(amount, 123456.5)
  })

  it('formats compact amounts and dates with the chosen settings', async () => {
    const { finance, store } = await open()
    assert.match(finance.formatCompactCurrency(1500000), /₹.*(L|M)/)
    assert.equal(finance.formatDate('2026-03-05'), '05/03/2026')
    store.updateSettings('regional', { dateFormat: 'MM/DD/YYYY' })
    assert.equal(finance.formatDate('2026-03-05'), '03/05/2026')
    store.updateSettings('regional', { dateFormat: 'YYYY-MM-DD' })
    assert.equal(finance.formatDate('2026-03-05'), '2026-03-05')
  })
})

describe('data export, import and clear', () => {
  it('exports every collection plus settings', async () => {
    const { dm, store } = await open()
    store.updateSettings('profile', { fullName: 'Asha' })
    const backup = dm.buildBackup(new Date('2026-03-20T10:00:00Z'))
    assert.deepEqual([backup.format, backup.version, backup.exportedAt], ['finance-manager-backup', 1, '2026-03-20T10:00:00.000Z'])
    assert.deepEqual(Object.keys(backup.data).sort(), ['accounts', 'bills', 'budgets', 'categories', 'contributions', 'goals', 'recurring', 'transactions', 'transfers'])
    assert.equal(backup.data.transactions.length, 1)
    assert.equal(backup.settings.profile.fullName, 'Asha')
  })

  it('round-trips: a valid export imports into an emptied store', async () => {
    const app = await open()
    const json = JSON.stringify(app.dm.buildBackup())
    app.dm.clearAllData()
    assert.equal((await app.svc.transactionService.list()).length, 0)

    const parsed = app.dm.parseBackup(json)
    assert.equal(parsed.ok, true)
    assert.equal(parsed.backup.counts.transactions, 1)
    app.dm.applyBackup(parsed.backup)
    const restored = await app.svc.transactionService.list()
    assert.deepEqual([restored.length, restored[0].amount], [1, 250.5])
    assert.equal((await open()).dm.parseBackup(json).ok, true)
  })

  it('rejects invalid files and leaves existing data untouched', async () => {
    const app = await open()
    const good = app.dm.buildBackup()
    const mutate = (fn) => {
      const copy = structuredClone(good)
      fn(copy)
      return JSON.stringify(copy)
    }
    const before = snapshot()
    const rejects = [
      ['not json', '{oops', /not valid JSON/],
      ['wrong app', JSON.stringify({ hello: 'world' }), /not a Finance Manager backup/],
      ['future version', mutate((b) => (b.version = 2)), /not supported/],
      ['missing collection', mutate((b) => delete b.data.bills), /bills/],
      ['invalid record', mutate((b) => (b.data.transactions[0].amount = 'lots')), /invalid record.*transactions/],
      ['missing account', mutate((b) => (b.data.transactions[0].accountId = 'ghost')), /missing accounts/],
      ['missing category', mutate((b) => (b.data.transactions[0].categoryId = 'ghost')), /missing categories/],
      ['duplicate ids', mutate((b) => b.data.transactions.push(structuredClone(b.data.transactions[0]))), /duplicate id/],
      ['orphan contribution', mutate((b) => b.data.contributions.push({ id: 'c', goalId: 'nope', type: 'CONTRIBUTION', amount: 5, date: '2026-01-01' })), /missing goals/],
    ]
    for (const [name, text, pattern] of rejects) {
      const result = app.dm.parseBackup(text)
      assert.equal(result.ok, false, name)
      assert.match(result.errors.join(' '), pattern, name)
    }
    assert.equal(app.dm.parseBackup(JSON.stringify({ ...good, settings: 'junk' })).backup.settings.appearance.theme, 'system') // bad settings never block an import
    assert.equal(snapshot(), before) // nothing was written by any validation
  })

  it('restores the previous data if saving fails part-way', async () => {
    const app = await open()
    const incoming = app.dm.parseBackup(JSON.stringify({ ...app.dm.buildBackup(), data: { ...app.dm.buildBackup().data, transactions: [{ ...tx, id: 'other', amount: 1 }] } })).backup
    const before = snapshot()
    const realSet = globalThis.localStorage.setItem
    let writes = 0
    globalThis.localStorage.setItem = (key, value) => {
      writes += 1
      if (writes === 4) throw new Error('quota')
      realSet(key, value)
    }
    assert.throws(() => app.dm.applyBackup(incoming), /Nothing was changed/)
    globalThis.localStorage.setItem = realSet
    assert.equal(snapshot(), before)
    assert.equal((await app.svc.transactionService.list())[0].id, 't1')
  })

  it('clears user data but keeps default categories and settings', async () => {
    const app = await open()
    app.store.updateSettings('appearance', { theme: 'dark' })
    app.dm.clearAllData()
    const list = async (s) => (await app.svc[s].list()).length
    assert.deepEqual([await list('transactionService'), await list('accountService'), await list('goalService')], [0, 0, 0])
    assert.ok((await list('categoryService')) > 0)
    assert.equal(app.store.getSettings().appearance.theme, 'dark')
    // stays empty after a restart (does not re-seed sample data)
    const restarted = await open()
    assert.equal((await restarted.svc.accountService.list()).length, 0)
  })

  it('reuses the CSV export for all transactions', async () => {
    const [reports, csv] = await h.session('/src/utils/reports.js', '/src/utils/csv.js')
    const rows = reports.transactionExportRows([tx], new Map([['food', categories[0]]]), new Map([['a1', accounts[0]]]))
    const out = csv.toCsv(rows)
    assert.match(out, /Date,Title,Type,Category,Account,Amount/)
    assert.match(out, /2026-03-10,Lunch,EXPENSE,Food,Main,250.5/)
  })
})

describe('preferences are consumable by the pages that apply them', () => {
  it('only offers landing pages that exist in the navigation', async () => {
    const [model, nav] = await h.session('/src/settings/settingsModel.js', '/src/config/navigation.js')
    const routes = new Set(nav.navItems.map((item) => item.to))
    for (const path of Object.keys(model.LANDING_PAGES)) assert.ok(routes.has(path), path)
  })

  it('offers only sort options that the transaction list understands', async () => {
    const [model, filters] = await h.session('/src/settings/settingsModel.js', '/src/features/transactions/filterTransactions.js')
    const known = filters.SORT_OPTIONS.map((o) => o.value)
    for (const sort of Object.keys(model.TRANSACTION_SORTS)) assert.ok(known.includes(sort), sort)
    const transactions = [{ title: 'a', amount: 5, date: '2026-01-01', type: 'EXPENSE', categoryId: 'x', accountId: 'y' }, { title: 'b', amount: 9, date: '2026-02-01', type: 'EXPENSE', categoryId: 'x', accountId: 'y' }]
    assert.equal(filters.applyFilters(transactions, { ...filters.DEFAULT_FILTERS, sort: 'highest' })[0].title, 'b')
    assert.equal(filters.applyFilters(transactions, { ...filters.DEFAULT_FILTERS, sort: 'oldest' })[0].title, 'a')
  })

  it('treats the saved default sort as "no filter applied"', async () => {
    const [filters] = await h.session('/src/features/transactions/filterTransactions.js')
    const defaults = { ...filters.DEFAULT_FILTERS, sort: 'oldest' }
    assert.equal(filters.hasActiveFilters({ ...defaults }, defaults), false)
    assert.equal(filters.hasActiveFilters({ ...defaults, sort: 'newest' }, defaults), true)
    assert.equal(filters.hasActiveFilters({ ...defaults, search: 'x' }, defaults), true)
    assert.equal(filters.hasActiveFilters({ ...filters.DEFAULT_FILTERS }), false) // unchanged default behaviour
  })
})
