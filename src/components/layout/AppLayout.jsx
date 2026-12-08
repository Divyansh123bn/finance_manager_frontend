import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useRecurringProcessor } from '../../hooks/useRecurringProcessor'
import Header from './Header'
import Sidebar from './Sidebar'

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const generation = useRecurringProcessor()

  return (
    <div className="min-h-screen lg:flex">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenuClick={() => setMenuOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet key={generation} />
        </main>
      </div>
    </div>
  )
}
