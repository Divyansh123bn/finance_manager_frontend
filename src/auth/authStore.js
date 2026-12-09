import { clearStoredSession, AUTH_KEY, readStoredSession, writeStoredSession } from './authStorage'

// Synchronous external store (same pattern as settingsStore): the router needs to know whether a session exists
// on the very first render, and the HTTP layer needs the token outside React.
let session
let loaded = false
let notice = null
let expiryTimer = null
const listeners = new Set()

const notify = () => listeners.forEach((listener) => listener())

function scheduleExpiry() {
  clearTimeout(expiryTimer)
  expiryTimer = null
  if (!session) return
  const delay = session.expiresAt - Date.now()
  // setTimeout cannot hold delays above ~24.8 days; longer sessions are re-checked by the 401 handling.
  if (delay > 0 && delay < 2 ** 31 - 1) {
    expiryTimer = setTimeout(() => endSession('expired'), delay)
    expiryTimer.unref?.() // Node only: lets test processes exit; browsers return a number
  }
}

export function getSession() {
  if (!loaded) {
    session = readStoredSession()
    loaded = true
    scheduleExpiry()
  }
  return session ?? null
}

export const getAccessToken = () => getSession()?.accessToken ?? null

export function setSession(next) {
  session = next
  loaded = true
  notice = null
  writeStoredSession(next)
  scheduleExpiry()
  notify()
}

// reason 'expired' makes the sign-in page explain why the user was sent back; a normal sign-out passes nothing.
export function endSession(reason = null) {
  if (getSession() === null && !reason) return
  session = null
  loaded = true
  notice = reason === 'expired' ? 'Your session has expired. Please sign in again.' : null
  clearStoredSession()
  scheduleExpiry()
  notify()
}

// Read once by the sign-in page, then forgotten.
export function consumeNotice() {
  const current = notice
  notice = null
  return current
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Another tab signed in or out.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === AUTH_KEY || event.key === null) {
      loaded = false
      session = undefined
      getSession()
      notify()
    }
  })
}
