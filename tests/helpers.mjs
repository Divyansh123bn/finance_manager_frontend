import { createServer } from 'vite'

// Loads app modules through Vite (so extensionless imports work) with an in-memory localStorage.
export async function createHarness() {
  const store = new Map()
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, value),
    removeItem: (key) => store.delete(key),
  }
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' })

  return {
    store,
    load: (path) => server.ssrLoadModule(path),
    // A new adapter instance has an empty in-memory cache, like a page reload with the same localStorage.
    async reload() {
      server.moduleGraph.invalidateAll()
      const { mockAdapter } = await server.ssrLoadModule('/src/mock/mockAdapter.js')
      return mockAdapter
    },
    // Simulates an app (re)start: loads the given modules in one fresh module graph, so they all share
    // one adapter instance that reads the same localStorage.
    async session(...paths) {
      server.moduleGraph.invalidateAll()
      const modules = []
      for (const path of paths) modules.push(await server.ssrLoadModule(path))
      return modules
    },
    seedStore(collection, items) {
      store.set(`finance-manager:v1:${collection}`, typeof items === 'string' ? items : JSON.stringify(items))
    },
    readStore: (collection) => JSON.parse(store.get(`finance-manager:v1:${collection}`)),
    close: () => server.close(),
  }
}

export const request = (adapter, method, url, data) =>
  adapter({ method, url, data: data && JSON.stringify(data) }).then(
    (response) => response.data,
    (error) => ({ error: true, status: error.response?.status, message: error.message }),
  )
