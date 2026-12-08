import { DEFAULT_SETTINGS, normalizeSettings } from './settingsModel'

// Synchronous local store: theme and number/date formatting must be known before the first render.
// Invalid or missing stored data falls back to defaults field by field.
export const SETTINGS_KEY = 'finance-manager:v1:settings'

let cache = null
const listeners = new Set()

const notify = () => listeners.forEach((listener) => listener())

function read() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return normalizeSettings(raw ? JSON.parse(raw) : null)
  } catch {
    return normalizeSettings(null)
  }
}

export function getSettings() {
  cache ??= read()
  return cache
}

export function saveSettings(next) {
  const normalized = normalizeSettings(next)
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalized))
  } catch {
    // Storage unavailable or full: settings still apply for this session.
  }
  cache = normalized
  notify()
  return normalized
}

export function updateSettings(section, values) {
  const current = getSettings()
  return saveSettings({ ...current, [section]: { ...current[section], ...values } })
}

export const resetSettings = () => saveSettings(DEFAULT_SETTINGS)

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Another tab changed the settings.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === SETTINGS_KEY) {
      cache = null
      notify()
    }
  })
}
