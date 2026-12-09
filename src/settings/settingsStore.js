import { DEFAULT_SETTINGS, normalizeSettings } from './settingsModel'

// Synchronous local store: theme and number/date formatting must be known before the first render.
// Invalid or missing stored data falls back to defaults field by field.
export const SETTINGS_KEY = 'finance-manager:v1:settings'

let cache = null
// Counts local saves, so a slow server response can tell whether the user changed something since it was requested.
let revision = 0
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
  revision += 1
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

// Signing out: the cached copy belongs to the account that left (the server keeps the real one).
export function clearLocalSettings() {
  try {
    localStorage.removeItem(SETTINGS_KEY)
  } catch {
    // Storage unavailable: only the in-memory copy is reset.
  }
  cache = normalizeSettings(null)
  notify()
}

export const getRevision = () => revision

// Applies settings loaded from the server unless the user saved something locally in the meantime.
export function applyServerSettings(stored, sinceRevision) {
  if (revision !== sinceRevision) return false
  saveSettings(stored)
  return true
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
