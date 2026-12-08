import { Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { navItems } from '../../config/navigation'

export default function Header({ onMenuClick }) {
  const { pathname } = useLocation()
  const current = navItems.find(({ to }) => (to === '/' ? pathname === '/' : pathname.startsWith(to)))

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-navy-100 bg-white px-4 sm:px-6 lg:px-8">
      <button
        type="button"
        aria-label="Open navigation menu"
        onClick={onMenuClick}
        className="rounded-lg p-2 text-navy-700 hover:bg-navy-50 lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>
      <h2 className="text-base font-semibold text-navy-900">{current?.label ?? 'Finance Manager'}</h2>
      <div
        className="ml-auto flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-700"
        aria-label="User profile"
      >
        FM
      </div>
    </header>
  )
}
