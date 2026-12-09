import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useRecurringProcessor } from '../../hooks/useRecurringProcessor'
import { useServerSettings } from '../../settings/useServerSettings'
import { useSettings } from '../../settings/SettingsContext'
import Header from './Header'
import Sidebar from './Sidebar'

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const generation = useRecurringProcessor()
  useServerSettings()
  const { settings } = useSettings()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { landingPage } = settings.preferences
  const { currency, dateFormat } = settings.regional

  // Open the preferred landing page once when the app is opened at "/".
  const landed = useRef(false)
  useEffect(() => {
    if (landed.current) return
    landed.current = true
    if (pathname === '/' && landingPage !== '/') navigate(landingPage, { replace: true })
  }, [landingPage, navigate, pathname])

  return (
    <div className="min-h-screen lg:flex">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenuClick={() => setMenuOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {/* Remount pages when display formatting changes so every screen re-renders with the new settings. */}
          <Outlet key={`${generation}-${currency}-${dateFormat}`} />
        </main>
      </div>
    </div>
  )
}
