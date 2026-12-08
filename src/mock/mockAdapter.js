import { seedData } from './seed'

// Axios adapter that mimics a REST backend (GET/POST/PUT/DELETE on /<collection>[/<id>]).
// Data is persisted in localStorage; seed data is written only when a collection has never been stored,
// so user changes survive reloads. Services only talk to axios, so removing this adapter
// switches them to the real API.
const STORAGE_PREFIX = 'finance-manager:v1:'
const LATENCY_MS = 250
const collections = {}

function readStored(name) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + name)
    const parsed = raw === null ? null : JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : null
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
    collections[name] = stored ?? structuredClone(seedData[name])
    if (!stored) persist(name)
  }
  return collections[name]
}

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
      items.splice(index, 1)
      persist(name)
      return respond(config, 204, null)
    default:
      return respond(config, 405, { message: `Method ${method} not allowed` })
  }
}
