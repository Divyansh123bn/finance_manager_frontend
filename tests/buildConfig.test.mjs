import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'

const vite = join(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js')

// Runs a real production build into a temporary folder. An empty VITE_API_BASE_URL in the environment overrides any
// value from a local .env file, so the "missing" case is the same on every machine.
function build(apiUrl) {
  const outDir = mkdtempSync(join(tmpdir(), 'fm-build-'))
  const result = spawnSync(process.execPath, [vite, 'build', '--outDir', outDir, '--emptyOutDir'], {
    env: { ...process.env, VITE_API_BASE_URL: apiUrl },
    encoding: 'utf8',
  })
  return { ...result, outDir, output: `${result.stdout}${result.stderr}` }
}

describe('production build configuration', () => {
  it('fails clearly when VITE_API_BASE_URL is missing or invalid', () => {
    for (const value of ['', '   ', 'not-a-url', 'ftp://files.example.test/api']) {
      const result = build(value)
      assert.notEqual(result.status, 0, `build should fail for "${value}"`)
      assert.match(result.output, /VITE_API_BASE_URL/)
    }
  })

  it('builds with a valid API URL, bakes it in, and ships an index.html without inline scripts', () => {
    const result = build('https://api.example.test/api')
    assert.equal(result.status, 0, result.output)
    const bundle = readdirSync(join(result.outDir, 'assets')).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(result.outDir, 'assets', f), 'utf8')).join('')
    assert.ok(bundle.includes('https://api.example.test/api'))
    const html = readFileSync(join(result.outDir, 'index.html'), 'utf8')
    // The Content-Security-Policy uses script-src 'self': every script must come from a file.
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
    assert.ok(scripts.length >= 2)
    for (const [, attributes, body] of scripts) {
      assert.match(attributes, /\bsrc=/)
      assert.equal(body.trim(), '')
    }
    assert.ok(readdirSync(result.outDir).includes('theme-init.js'))
  })
})

describe('Render static site configuration', () => {
  const yaml = readFileSync(join(process.cwd(), 'render.yaml'), 'utf8')
  it('publishes dist with the build command, an SPA rewrite and no hardcoded API URL', () => {
    assert.match(yaml, /runtime: static/)
    assert.match(yaml, /buildCommand: npm ci && npm run build/)
    assert.match(yaml, /staticPublishPath: dist/)
    assert.match(yaml, /type: rewrite\s+source: \/\*\s+destination: \/index\.html/)
    assert.match(yaml, /key: VITE_API_BASE_URL\s+sync: false/)
    assert.doesNotMatch(yaml, /VITE_API_BASE_URL\s+value:/)
  })
  it('sends a strict Content-Security-Policy and the basic security headers', () => {
    const csp = yaml.match(/name: Content-Security-Policy\s+(?:#[^\n]*\n\s*)*value: "([^"]+)"/)?.[1]
    assert.ok(csp, 'no CSP found')
    assert.match(csp, /default-src 'self'/)
    assert.match(csp, /script-src 'self'(;|$)/)
    assert.match(csp, /frame-ancestors 'none'/)
    assert.match(csp, /object-src 'none'/)
    assert.doesNotMatch(csp, /unsafe-eval|script-src[^;]*unsafe-inline|\*(;|$)/)
    for (const header of ['X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Strict-Transport-Security']) {
      assert.ok(yaml.includes(`name: ${header}`), header)
    }
  })
})
