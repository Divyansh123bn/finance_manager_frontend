import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// The API address is baked into the bundle at build time. A build without it would silently point at localhost,
// so every build (not the dev server) must be given a valid http(s) URL, for example https://api.example.com/api.
export function requireApiBaseUrl(value) {
  const hint = 'Set it for the build, e.g. VITE_API_BASE_URL=https://<backend-host>/api (see .env.example).'
  if (!value || !value.trim()) throw new Error(`VITE_API_BASE_URL is not set. ${hint}`)
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error(`VITE_API_BASE_URL is not a valid URL ("${value}"). ${hint}`)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`VITE_API_BASE_URL must start with http:// or https:// (got "${value}"). ${hint}`)
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  if (command === 'build') requireApiBaseUrl(loadEnv(mode, process.cwd(), 'VITE_').VITE_API_BASE_URL)
  return { plugins: [react(), tailwindcss()] }
})
