import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import DemoBanner from '../components/DemoBanner'
import BottomNav from './BottomNav'
import Header from './Header'
import Sidebar from './Sidebar'

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex min-h-screen gap-4 p-3 pb-24 lg:p-4 lg:pb-4">
      <div className="no-print">
        <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="no-print">
          <Header onOpenMobile={() => setMobileOpen(true)} />
        </div>
        <div className="px-1 pt-3 lg:px-2">
          <DemoBanner />
        </div>
        <main className="flex-1 px-1 py-4 lg:px-2">
          <Outlet />
        </main>
      </div>
      <div className="no-print">
        <BottomNav />
      </div>
    </div>
  )
}
