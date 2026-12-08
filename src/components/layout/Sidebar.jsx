import { Wallet, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { navItems } from '../../config/navigation'

function SidebarContent({ onNavigate, onClose }) {
  return (
    <div className="palette-light flex h-full flex-col bg-navy-900 p-4 text-navy-200">
      <div className="mb-8 flex items-center justify-between px-2">
        <div className="flex items-center gap-2 text-lg font-semibold text-white">
          <Wallet className="h-6 w-6 text-emerald-400" />
          Finance Manager
        </div>
        {onClose && (
          <button type="button" aria-label="Close navigation menu" onClick={onClose} className="rounded p-1 hover:bg-navy-800 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <nav aria-label="Main" className="flex flex-col gap-1">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? 'bg-emerald-500/15 text-emerald-400' : 'hover:bg-navy-800 hover:text-white'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default function Sidebar({ open, onClose }) {
  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        <SidebarContent />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy-950/60" onClick={onClose} aria-hidden="true" />
          <aside className="relative h-full w-64 shadow-xl">
            <SidebarContent onNavigate={onClose} onClose={onClose} />
          </aside>
        </div>
      )}
    </>
  )
}
