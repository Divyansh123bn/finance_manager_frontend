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
    // Loads the given modules in one fresh module graph (like an app start with the same localStorage).
    async session(...paths) {
      server.moduleGraph.invalidateAll()
      const modules = []
      for (const path of paths) modules.push(await server.ssrLoadModule(path))
      return modules
    },
    close: () => server.close(),
  }
}
