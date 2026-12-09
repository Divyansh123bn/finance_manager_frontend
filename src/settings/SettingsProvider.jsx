import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { getSession } from '../auth/authStore'
import { settingsService } from '../services'
import { getErrorMessage } from '../services/apiClient'
import { SettingsContext } from './SettingsContext'
import { getSettings, resetSettings, saveSettings, subscribe, updateSettings } from './settingsStore'
import { watchTheme } from './theme'

const NOTICE_MS = 4000

// Server saves run one after another, in the order the user made the changes, so quick successive changes can neither
// race on the server nor be overwritten by an older request that arrives later.
let saveQueue = Promise.resolve()

// The server requires a profile name; an empty one (for example after a reset) falls back to the account's details.
function withAccountProfile(settings) {
  const user = getSession()?.user
  const { fullName, email } = settings.profile
  if (!user || fullName.trim()) return settings
  return { ...settings, profile: { ...settings.profile, fullName: user.name, email: email || user.email } }
}

// Makes the settings available everywhere and applies theme and density to the document.
// The local copy is the fast cache (theme and formats must be known before the first render); every change is
// also saved on the server, and what the server stores replaces the local copy.
export default function SettingsProvider({ children }) {
  const settings = useSyncExternalStore(subscribe, getSettings)
  const [resolvedTheme, setResolvedTheme] = useState(() => document.documentElement.dataset.theme ?? 'light')
  const [notice, setNotice] = useState(null)
  const noticeTimer = useRef(null)

  const { theme } = settings.appearance
  const { density } = settings.preferences

  useEffect(() => watchTheme(theme, { onResolve: setResolvedTheme }), [theme])
  useEffect(() => {
    document.documentElement.dataset.density = density
  }, [density])
  useEffect(() => () => clearTimeout(noticeTimer.current), [])

  // Short confirmation message that survives the page remount caused by regional changes.
  const showNotice = useCallback((section, message) => {
    clearTimeout(noticeTimer.current)
    setNotice({ section, message })
    noticeTimer.current = setTimeout(() => setNotice(null), NOTICE_MS)
  }, [])

  const pushToServer = useCallback(
    (local, section) => {
      if (!getSession()) return local
      saveQueue = saveQueue
        .then(() => settingsService.update(withAccountProfile(local)))
        .then((stored) => {
          // Skip if the user changed something again meanwhile; that change has its own save in flight.
          if (JSON.stringify(getSettings()) === JSON.stringify(local)) saveSettings(stored)
        })
        .catch((error) => showNotice(section, `Saved on this device only: ${getErrorMessage(error)}`))
      return local
    },
    [showNotice],
  )

  const value = useMemo(
    () => ({
      settings,
      resolvedTheme,
      notice,
      showNotice,
      updateSection: (section, values) => pushToServer(updateSettings(section, values), section),
      saveAll: (next) => pushToServer(saveSettings(next), 'data'),
      resetSettings: () => pushToServer(resetSettings(), 'data'),
    }),
    [settings, resolvedTheme, notice, showNotice, pushToServer],
  )
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}
