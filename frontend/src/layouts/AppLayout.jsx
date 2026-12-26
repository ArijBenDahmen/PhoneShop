import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import BottomNav from './BottomNav'
import Header from './Header'
import Sidebar from './Sidebar'

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)

  const { pathname } = useLocation()

  return (
    <div className="flex min-h-screen gap-4 p-3 pb-24 lg:p-4 lg:pb-4">
      <div className="no-print">
        <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="no-print">
          <Header onOpenMobile={() => setMobileOpen(true)} />
        </div>
        <main key={pathname} className="rise flex-1 px-1 py-5 lg:px-2">
          <Outlet />
        </main>
      </div>
      <div className="no-print">
        <BottomNav />
      </div>
    </div>
  )
}
