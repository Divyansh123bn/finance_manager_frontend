// The signed-in session, kept in localStorage so a refresh or a new tab stays signed in.
// Stored: { accessToken, expiresAt (ms since epoch), user: { id, name, email } }.
// localStorage is readable by any script on the page, so the app must never render untrusted HTML; the token is
// short-lived (the backend issues 1 hour tokens, no refresh token) and is dropped as soon as it expires.
export const AUTH_KEY = 'finance-manager:v1:auth'

const isSession = (value) =>
  value !== null &&
  typeof value === 'object' &&
  typeof value.accessToken === 'string' &&
  value.accessToken.length > 0 &&
  Number.isFinite(value.expiresAt) &&
  value.user !== null &&
  typeof value.user === 'object' &&
  typeof value.user.id === 'string'

export function clearStoredSession() {
  try {
    localStorage.removeItem(AUTH_KEY)
  } catch {
    // Storage unavailable: nothing was persisted anyway.
  }
}

// Returns the stored session, or null when there is none, it is unreadable, or it has expired (and removes it).
export function readStoredSession(now = Date.now()) {
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    if (raw === null) return null
    const parsed = JSON.parse(raw)
    if (isSession(parsed) && parsed.expiresAt > now) return parsed
  } catch {
    // Corrupt or unavailable storage is treated as signed out.
  }
  clearStoredSession()
  return null
}

export function writeStoredSession(session) {
  try {
    localStorage.setItem(AUTH_KEY, JSON.stringify(session))
  } catch {
    // Storage unavailable or full: the session still works for this tab until it is closed.
  }
}
