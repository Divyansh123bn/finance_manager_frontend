import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { SettingsContext } from './SettingsContext'
import { getSettings, resetSettings, saveSettings, subscribe, updateSettings } from './settingsStore'
import { watchTheme } from './theme'

const NOTICE_MS = 4000

// Makes the settings available everywhere and applies theme and density to the document.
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

  const value = useMemo(
    () => ({ settings, resolvedTheme, notice, showNotice, updateSection: updateSettings, saveAll: saveSettings, resetSettings }),
    [settings, resolvedTheme, notice, showNotice],
  )
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}
