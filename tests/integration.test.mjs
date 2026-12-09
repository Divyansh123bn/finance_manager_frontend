import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { createHarness } from './helpers.mjs'

const AUTH_KEY = 'finance-manager:v1:auth'
const session = (over = {}) => ({
  accessToken: 'token-1', expiresAt: Date.now() + 3_600_000, user: { id: 'u1', name: 'Asha', email: 'asha@example.com' }, ...over,
})

let h
before(async () => {
  h = await createHarness()
})
after(() => h.close())
beforeEach(() => h.store.clear())

// A fresh app start with the HTTP adapter replaced by a recorder. reply(config) returns { status, data } (default 200 {}).
async function open(reply = () => ({})) {
  const [api, store, services, actions, authService, model] = await h.session(
    '/src/services/apiClient.js', '/src/auth/authStore.js', '/src/services/index.js', '/src/services/goalActions.js',
    '/src/services/authService.js', '/src/auth/authModel.js',
  )
  const calls = []
  const gates = [] // promises that hold the next request in flight until released
  const adapter = async (config) => {
    const call = {
      method: config.method, url: config.url, params: config.params,
      auth: config.headers.get('Authorization'), body: config.data ? JSON.parse(config.data) : undefined,
    }
    calls.push(call)
    if (gates.length > 0) await gates.shift()
    const { status = 200, data = {} } = reply(call) ?? {}
    const response = { data, status, statusText: String(status), headers: {}, config }
    if (status >= 400) throw Object.assign(new Error(`status ${status}`), { response, config })
    return response
  }
  api.apiClient.defaults.adapter = adapter
  api.authClient.defaults.adapter = adapter
  return { api, store, services, actions, authService, model, calls, gates }
}

describe('JWT handling', () => {
  it('adds the Authorization header to API requests when signed in', async () => {
    h.store.set(AUTH_KEY, JSON.stringify(session()))
    const { services, calls } = await open()
    await services.accountService.list()
    assert.equal(calls[0].auth, 'Bearer token-1')
  })

  it('sends no token when signed out and never sends one to the sign-in endpoints', async () => {
    const { services, authService, store, calls } = await open((call) => (call.url === '/auth/login'
      ? { data: { accessToken: 'new', tokenType: 'Bearer', expiresIn: 3600, user: { id: 'u1', name: 'A', email: 'a@x.io' } } }
      : {}))
    await services.accountService.list()
    assert.equal(calls[0].auth, undefined)
    store.setSession(session())
    await authService.login({ email: 'a@x.io', password: 'password1' })
    assert.equal(calls[1].auth, undefined)
  })

  it('signs out once on a 401 and does not loop', async () => {
    h.store.set(AUTH_KEY, JSON.stringify(session()))
    const { services, store, calls } = await open(() => ({ status: 401, data: { message: 'Authentication required' } }))
    let changes = 0
    store.subscribe(() => (changes += 1))
    await assert.rejects(services.accountService.list())
    await assert.rejects(services.transactionService.list()) // now signed out: no token, no second sign-out
    assert.equal(store.getSession(), null)
    assert.equal(h.store.has(AUTH_KEY), false)
    assert.equal(changes, 1)
    assert.equal(calls[1].auth, undefined)
    assert.match(store.consumeNotice(), /session has expired/)
    assert.equal(store.consumeNotice(), null)
  })

  it('does not let a late 401 from an old token end a newer session', async () => {
    h.store.set(AUTH_KEY, JSON.stringify(session()))
    const { services, store, gates, calls } = await open(() => ({ status: 401 }))
    let release
    gates.push(new Promise((resolve) => (release = resolve)))
    const pending = services.accountService.list().catch(() => {})
    await new Promise((resolve) => setTimeout(resolve, 20))
    assert.equal(calls[0].auth, 'Bearer token-1') // the old request is in flight
    store.setSession(session({ accessToken: 'token-2' })) // signed in again before its response arrives
    release()
    await pending
    assert.equal(store.getSession()?.accessToken, 'token-2')
  })

  it('treats a 401 from the sign-in endpoint as a credentials error, not a session end', async () => {
    const { authService, store } = await open(() => ({ status: 401, data: { message: 'Invalid email or password' } }))
    store.setSession(session())
    await assert.rejects(authService.login({ email: 'a@x.io', password: 'wrong-pass' }))
    assert.equal(store.getSession()?.accessToken, 'token-1')
  })
})

describe('session storage', () => {
  it('restores a stored session and drops expired or corrupt ones', async () => {
    h.store.set(AUTH_KEY, JSON.stringify(session()))
    assert.equal((await open()).store.getSession().user.email, 'asha@example.com')

    h.store.set(AUTH_KEY, JSON.stringify(session({ expiresAt: Date.now() - 1 })))
    assert.equal((await open()).store.getSession(), null)
    assert.equal(h.store.has(AUTH_KEY), false)

    h.store.set(AUTH_KEY, '{not json')
    assert.equal((await open()).store.getSession(), null)
    h.store.set(AUTH_KEY, JSON.stringify({ accessToken: 'x' }))
    assert.equal((await open()).store.getSession(), null)
  })

  it('persists on sign-in, clears on sign-out and notifies subscribers', async () => {
    const { store } = await open()
    let changes = 0
    store.subscribe(() => (changes += 1))
    store.setSession(session())
    assert.equal(JSON.parse(h.store.get(AUTH_KEY)).accessToken, 'token-1')
    store.endSession()
    assert.equal(store.getSession(), null)
    assert.equal(h.store.has(AUTH_KEY), false)
    assert.equal(store.consumeNotice(), null) // a normal sign-out shows no "expired" message
    assert.equal(changes, 2)
  })

  it('turns the backend AuthResponse into a session', async () => {
    const { authService } = await open(() => ({ data: { accessToken: 'jwt', tokenType: 'Bearer', expiresIn: 3600, user: { id: 'u9', name: 'N', email: 'n@x.io', createdAt: 'x' } } }))
    const before = Date.now()
    const s = await authService.register({ name: 'N', email: 'n@x.io', password: 'password1' })
    assert.equal(s.accessToken, 'jwt')
    assert.deepEqual(s.user, { id: 'u9', name: 'N', email: 'n@x.io' })
    assert.ok(s.expiresAt >= before + 3_600_000 && s.expiresAt <= Date.now() + 3_600_000)
  })
})

describe('sign-in and registration forms', () => {
  it('validates like the backend', async () => {
    const { model } = await open()
    assert.deepEqual(Object.keys(model.validateLogin({ email: 'nope', password: '' })).sort(), ['email', 'password'])
    assert.deepEqual(model.validateLogin({ email: 'a@x.io', password: 'x' }), {})
    const bad = model.validateRegister({ name: ' ', email: 'a@x.io', password: 'short', confirmPassword: 'short' })
    assert.deepEqual(Object.keys(bad).sort(), ['name', 'password'])
    assert.equal(model.validateRegister({ name: 'A', email: 'a@x.io', password: 'password1', confirmPassword: 'password2' }).confirmPassword, 'Passwords do not match')
    assert.deepEqual(model.validateRegister({ name: 'A', email: 'a@x.io', password: 'password1', confirmPassword: 'password1' }), {})
  })

  it('maps backend field errors and a taken email onto the fields', async () => {
    const { model } = await open()
    const validation = { response: { status: 400, data: { message: 'Validation failed', data: { email: 'Email must be valid', other: 'x' } } } }
    assert.deepEqual(model.toFieldErrors(validation, ['name', 'email']), { email: 'Email must be valid' })
    assert.deepEqual(model.toFieldErrors({ response: { status: 409, data: {} } }, ['email']), { email: 'This email is already registered' })
    assert.deepEqual(model.toFieldErrors({ response: { status: 401, data: {} } }, ['email']), {})
  })
})

describe('API routes and payloads', () => {
  beforeEach(() => h.store.set(AUTH_KEY, JSON.stringify(session())))

  it('uses the plain resource routes', async () => {
    const { services: s, calls } = await open()
    await s.accountService.list()
    await s.accountService.update('a1', { name: 'X' })
    await s.transactionService.create({ title: 't' })
    await s.transferService.remove('t1')
    await s.budgetService.get('b1')
    await s.categoryService.list()
    assert.deepEqual(calls.map((c) => `${c.method} ${c.url}`), [
      'get /accounts', 'put /accounts/a1', 'post /transactions', 'delete /transfers/t1', 'get /budgets/b1', 'get /categories',
    ])
  })

  it('pauses, resumes and processes recurring items through the backend', async () => {
    const { services: s, calls } = await open(() => ({ data: { created: 2 } }))
    await s.recurringService.pause('r1')
    await s.recurringService.resume('r1')
    assert.deepEqual(await s.recurringService.process(), { created: 2 })
    assert.deepEqual(calls.map((c) => `${c.method} ${c.url}`), ['post /recurring/r1/pause', 'post /recurring/r1/resume', 'post /recurring/process'])
  })

  it('pays a bill with POST /bills/{id}/pay naming the cycle', async () => {
    const { services: s, calls } = await open()
    await s.billService.pay({ id: 'b1', dueDate: '2026-06-20' })
    assert.equal(calls[0].method, 'post')
    assert.equal(calls[0].url, '/bills/b1/pay')
    assert.deepEqual(calls[0].params, { dueDate: '2026-06-20' })
    assert.equal(calls.length, 1) // no client-side transaction creation or bill update
  })

  it('creates a goal with the starting balance in the same request and no separate entry', async () => {
    const { actions, calls } = await open()
    await actions.createGoal({ name: 'Trip', targetAmount: 1000 }, 250)
    assert.equal(calls.length, 1)
    assert.equal(`${calls[0].method} ${calls[0].url}`, 'post /goals')
    assert.equal(calls[0].body.currentAmount, 250)
    await actions.createGoal({ name: 'Trip', targetAmount: 1000 })
    assert.equal(calls[1].body.currentAmount, 0)
  })

  it('uses the nested contribution routes and the status route', async () => {
    const { actions, services, calls } = await open()
    await services.contributionService.list()
    await actions.saveEntry('g1', { type: 'CONTRIBUTION', amount: 5 }, { requestId: 'req-1' })
    await actions.saveEntry('g1', { type: 'WITHDRAWAL', amount: 2 }, { existing: { id: 'e1' } })
    await actions.removeEntry('g1', 'e1')
    await actions.setGoalStatus('g1', 'PAUSED')
    await actions.removeGoal('g1')
    assert.deepEqual(calls.map((c) => `${c.method} ${c.url}`), [
      'get /goals/contributions', 'post /goals/g1/contributions', 'put /goals/g1/contributions/e1',
      'delete /goals/g1/contributions/e1', 'put /goals/g1/status', 'delete /goals/g1',
    ])
    assert.equal(calls[1].body.requestId, 'req-1')
    assert.deepEqual(calls[4].body, { status: 'PAUSED' })
  })

  it('treats "already recorded" as success but surfaces other conflicts', async () => {
    let message = 'This contribution was already recorded'
    const { actions } = await open(() => ({ status: 409, data: { message } }))
    assert.equal(await actions.saveEntry('g1', { type: 'CONTRIBUTION', amount: 5 }, { requestId: 'r' }), null)
    message = 'Only active goals can receive contributions. Resume the goal first.'
    await assert.rejects(
      actions.saveEntry('g1', { type: 'CONTRIBUTION', amount: 5 }, { requestId: 'r' }),
      (error) => /Resume the goal/.test(error.response.data.message),
    )
  })

  it('reads and saves settings and uses the data routes', async () => {
    const { services: s, calls } = await open()
    await s.settingsService.get()
    await s.settingsService.update({ a: 1 })
    await s.dataService.export()
    await s.dataService.import({ format: 'finance-manager-backup' })
    await s.dataService.clear()
    assert.deepEqual(calls.map((c) => `${c.method} ${c.url}`), [
      'get /settings', 'put /settings', 'get /data/export', 'post /data/import', 'delete /data',
    ])
    assert.ok(calls.every((c) => c.auth === 'Bearer token-1'))
  })
})
