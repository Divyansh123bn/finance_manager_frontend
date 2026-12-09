import { LogOut, Menu } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { useSettings } from '../../settings/SettingsContext'
import Avatar from '../ui/Avatar'
import { navItems } from '../../config/navigation'

export default function Header({ onMenuClick }) {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const { settings } = useSettings()
  const { fullName, avatarUrl } = settings.profile
  const current = navItems.find(({ to }) => (to === '/' ? pathname === '/' : pathname.startsWith(to)))

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-navy-100 bg-surface px-4 sm:px-6 lg:px-8">
      <button
        type="button"
        aria-label="Open navigation menu"
        onClick={onMenuClick}
        className="rounded-lg p-2 text-navy-700 hover:bg-navy-50 lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>
      <h2 className="text-base font-semibold text-navy-900">{current?.label ?? 'Finance Manager'}</h2>
      <div className="ml-auto flex items-center gap-2">
        <Link to="/settings" aria-label={fullName ? `Profile: ${fullName}` : 'Profile and settings'} title={fullName || 'Profile and settings'}>
          <Avatar fullName={fullName} imageUrl={avatarUrl} />
        </Link>
        <button
          type="button"
          onClick={logout}
          aria-label="Sign out"
          title={user ? `Sign out (${user.email})` : 'Sign out'}
          className="rounded-lg p-2 text-navy-500 hover:bg-navy-50 hover:text-navy-800"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  )
}
