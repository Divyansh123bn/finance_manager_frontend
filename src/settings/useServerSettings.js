import { useEffect } from 'react'
import { settingsService } from '../services'
import { applyServerSettings, getRevision } from './settingsStore'

// Loads the signed-in user's settings from the server once the app opens and makes them the local copy, unless the
// user already changed a setting while the request was on its way (their change is then saved to the server instead).
// If the server cannot be reached the cached copy keeps working.
export function useServerSettings() {
  useEffect(() => {
    let active = true
    const since = getRevision()
    settingsService
      .get()
      .then((stored) => active && applyServerSettings(stored, since))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])
}
