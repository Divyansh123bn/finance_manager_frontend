import { isSameBudgetSlot } from '../models/budget'
import { normalizeCollection } from './normalize'
import { seedData } from './seed'

// Axios adapter that mimics a REST backend (GET/POST/PUT/DELETE on /<collection>[/<id>]).
// Data is persisted in localStorage; seed data is written only when a collection has never been stored,
// so user changes survive reloads. Services only talk to axios, so removing this adapter
// switches them to the real API.
const STORAGE_PREFIX = 'finance-manager:v1:'
const LATENCY_MS = 250
const collections = {}

// Returns null when nothing usable is stored (missing key, invalid JSON, wrong shape).
function readStored(name) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + name)
    const parsed = raw === null ? null : JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    const items = normalizeCollection(name, parsed)
    return { items, migrated: JSON.stringify(items) !== raw }
  } catch {
    return null
  }
}

function persist(name) {
  try {
    localStorage.setItem(STORAGE_PREFIX + name, JSON.stringify(collections[name]))
  } catch {
    // Storage unavailable or full: keep working in memory for this session.
  }
}

function getCollection(name) {
  if (!Object.hasOwn(seedData, name)) return null
  if (!collections[name]) {
    const stored = readStored(name)
    collections[name] = stored?.items ?? structuredClone(seedData[name])
    if (!stored || stored.migrated) persist(name)
  }
  return collections[name]
}

// Referential integrity a real backend would enforce.
const isAccountInUse = (accountId) =>
  getCollection('transactions').some((t) => t.accountId === accountId) ||
  getCollection('transfers').some((t) => t.fromAccountId === accountId || t.toAccountId === accountId) ||
  getCollection('contributions').some((c) => c.accountId === accountId)

const respond = (config, status, data) => {
  const response = { data, status, statusText: String(status), headers: {}, config }
  if (status >= 400) {
    const error = new Error(data?.message ?? `Request failed with status ${status}`)
    error.response = response
    error.isAxiosError = true
    return Promise.reject(error)
  }
  return Promise.resolve(response)
}

export const mockAdapter = async (config) => {
  await new Promise((resolve) => setTimeout(resolve, LATENCY_MS))

  const [name, id] = (config.url ?? '').replace(/^\//, '').split('/')
  const items = getCollection(name)
  if (!items) return respond(config, 404, { message: `Unknown resource: ${name}` })

  const method = config.method?.toLowerCase()
  const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
  const index = id ? items.findIndex((item) => item.id === id) : -1
  if (id && index === -1 && method !== 'post') {
    return respond(config, 404, { message: `${name} ${id} not found` })
  }

  const now = new Date().toISOString()

  // Unique index on transactions.sourceKey: one transaction per recurring occurrence / bill payment.
  if (name === 'transactions' && method === 'post' && body?.sourceKey && items.some((t) => t.sourceKey === body.sourceKey)) {
    return respond(config, 409, { message: 'A transaction for this occurrence already exists' })
  }

  // Unique index on contributions.requestId makes retries and double submits exactly-once.
  if (name === 'contributions' && method === 'post' && body?.requestId && items.some((c) => c.requestId === body.requestId)) {
    return respond(config, 409, { message: 'This contribution was already recorded' })
  }

  if (name === 'budgets' && (method === 'post' || method === 'put')) {
    const candidate = { ...(index >= 0 ? items[index] : {}), ...body }
    if (items.some((b) => b.id !== id && isSameBudgetSlot(b, candidate))) {
      return respond(config, 409, { message: 'A budget for this category and period already exists' })
    }
  }

  switch (method) {
    case 'get':
      return respond(config, 200, id ? { ...items[index] } : items.map((item) => ({ ...item })))
    case 'post': {
      const created = { ...body, id: crypto.randomUUID(), createdAt: now, updatedAt: now }
      items.unshift(created)
      persist(name)
      return respond(config, 201, created)
    }
    case 'put': {
      const { createdAt } = items[index]
      items[index] = { ...items[index], ...body, id, createdAt, updatedAt: now }
      persist(name)
      return respond(config, 200, items[index])
    }
    case 'delete':
      if (name === 'goals' && getCollection('contributions').some((c) => c.goalId === id)) {
        return respond(config, 409, { message: 'Remove this goal’s contributions before deleting it' })
      }
      if (name === 'accounts' && isAccountInUse(id)) {
        return respond(config, 409, { message: 'This account has transactions or transfers and cannot be deleted. Archive it instead.' })
      }
      items.splice(index, 1)
      persist(name)
      return respond(config, 204, null)
    default:
      return respond(config, 405, { message: `Method ${method} not allowed` })
  }
}

// ---- Whole-store operations used by data management (export / import / clear) ----

export const COLLECTION_NAMES = Object.keys(seedData)

export const exportCollections = () => Object.fromEntries(COLLECTION_NAMES.map((name) => [name, structuredClone(getCollection(name))]))

// All-or-nothing: if any write fails, every collection is restored to what it was.
export function replaceCollections(data) {
  const previous = COLLECTION_NAMES.map((name) => [name, localStorage.getItem(STORAGE_PREFIX + name)])
  try {
    for (const name of COLLECTION_NAMES) localStorage.setItem(STORAGE_PREFIX + name, JSON.stringify(data[name]))
  } catch {
    for (const [name, raw] of previous) {
      if (raw === null) localStorage.removeItem(STORAGE_PREFIX + name)
      else localStorage.setItem(STORAGE_PREFIX + name, raw)
    }
    throw new Error('The data could not be saved (browser storage is full or unavailable). Nothing was changed.')
  }
  for (const name of COLLECTION_NAMES) collections[name] = structuredClone(data[name])
}
