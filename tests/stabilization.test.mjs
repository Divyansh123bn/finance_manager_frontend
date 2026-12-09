import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { createHarness } from './helpers.mjs'

let h, category, finance, api
before(async () => {
  h = await createHarness()
  ;[category, finance, api] = await h.session('/src/models/category.js', '/src/utils/finance.js', '/src/services/apiClient.js')
})
after(() => h.close())

describe('category form rules (same as the backend)', () => {
  const existing = [
    { id: 'c1', name: 'Food', type: 'EXPENSE' },
    { id: 'c2', name: 'Salary', type: 'INCOME' },
  ]
  const values = (over = {}) => ({ name: 'Gifts', type: 'EXPENSE', color: '#112233', ...over })

  it('accepts a valid category and builds the payload', () => {
    assert.deepEqual(category.validateCategory(values(), existing), {})
    assert.deepEqual(category.toCategoryPayload(values({ name: '  Gifts ' })), { name: 'Gifts', type: 'EXPENSE', color: '#112233' })
  })

  it('requires a name of at most 50 characters and a #rrggbb colour', () => {
    assert.equal(category.validateCategory(values({ name: '  ' }), existing).name, 'Category name is required')
    assert.match(category.validateCategory(values({ name: 'x'.repeat(51) }), existing).name, /50 characters/)
    assert.equal(category.validateCategory(values({ color: 'red' }), existing).color, 'Pick a valid colour')
    assert.equal(category.validateCategory(values({ type: 'OTHER' }), existing).type, 'Select a type')
  })

  it('rejects a duplicate name of the same type only, ignoring the category being edited', () => {
    assert.equal(category.validateCategory(values({ name: ' food ' }), existing).name, 'A category with this name already exists')
    assert.deepEqual(category.validateCategory(values({ name: 'Food', type: 'INCOME' }), existing), {})
    assert.deepEqual(category.validateCategory(values({ name: 'Food' }), existing, 'c1'), {})
  })
})

describe('error messages', () => {
  it('adds the field messages of a validation failure', () => {
    const error = { response: { data: { message: 'Validation failed', data: { amount: 'Amount must have at most 2 decimal places', title: 'Title is required' } } } }
    assert.equal(api.getErrorMessage(error), 'Validation failed: Amount must have at most 2 decimal places. Title is required')
  })
  it('keeps plain messages and explains a network failure', () => {
    assert.equal(api.getErrorMessage({ response: { data: { message: 'Insufficient balance. Available: 10.00' } } }), 'Insufficient balance. Available: 10.00')
    assert.match(api.getErrorMessage({ request: {}, message: 'Network Error' }), /Cannot reach the server/)
  })
})

describe('application time zone', () => {
  // 2026-06-14 20:00 UTC is already 01:30 on June 15 in India.
  const moment = new Date('2026-06-14T20:00:00Z')
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

  it('shows the wall clock of the configured zone', () => {
    assert.equal(iso(finance.appNow('Asia/Kolkata', moment)), '2026-06-15 01:30')
    assert.equal(iso(finance.appNow('UTC', moment)), '2026-06-14 20:00')
    assert.equal(iso(finance.appNow('America/Los_Angeles', moment)), '2026-06-14 13:00')
  })
  it('uses the browser clock when no zone is configured', () => {
    assert.equal(finance.appNow(undefined, moment), moment)
  })
})

describe('server settings versus local edits', () => {
  it('applies settings loaded from the server only when nothing was saved locally meanwhile', async () => {
    const [store, model] = await h.session('/src/settings/settingsStore.js', '/src/settings/settingsModel.js')
    const server = { ...model.DEFAULT_SETTINGS, appearance: { theme: 'dark' } }

    const since = store.getRevision()
    assert.equal(store.applyServerSettings(server, since), true)
    assert.equal(store.getSettings().appearance.theme, 'dark')

    // The user edits while a second server response is on its way: the edit must survive.
    const later = store.getRevision()
    store.updateSettings('profile', { fullName: 'Edited Locally' })
    assert.equal(store.applyServerSettings(model.DEFAULT_SETTINGS, later), false)
    assert.equal(store.getSettings().profile.fullName, 'Edited Locally')
    assert.equal(store.getSettings().appearance.theme, 'dark')
  })
})
