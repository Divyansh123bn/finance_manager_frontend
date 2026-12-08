import { seedData } from './seed'

// In-memory axios adapter that mimics a REST backend (GET/POST/PUT/DELETE on /<collection>[/<id>]).
// Services only talk to axios, so removing this adapter switches them to the real API.
const db = structuredClone(seedData)
const LATENCY_MS = 250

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

  const [collection, id] = (config.url ?? '').replace(/^\//, '').split('/')
  const items = db[collection]
  if (!items) return respond(config, 404, { message: `Unknown resource: ${collection}` })

  const method = config.method?.toLowerCase()
  const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
  const index = id ? items.findIndex((item) => item.id === id) : -1
  if (id && index === -1 && method !== 'post') {
    return respond(config, 404, { message: `${collection} ${id} not found` })
  }

  switch (method) {
    case 'get':
      return respond(config, 200, id ? items[index] : [...items])
    case 'post': {
      const created = { ...body, id: crypto.randomUUID() }
      items.unshift(created)
      return respond(config, 201, created)
    }
    case 'put': {
      items[index] = { ...items[index], ...body, id }
      return respond(config, 200, items[index])
    }
    case 'delete':
      items.splice(index, 1)
      return respond(config, 204, null)
    default:
      return respond(config, 405, { message: `Method ${method} not allowed` })
  }
}
