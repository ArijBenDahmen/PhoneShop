import { useLayoutEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import BottomNav from './BottomNav'
import Header from './Header'
import Sidebar from './Sidebar'

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)

  const { pathname } = useLocation()

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-dvh pb-[var(--bottom-nav)] lg:pb-0">
      <div className="no-print">
        <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="no-print">
          <Header onOpenMobile={() => setMobileOpen(true)} />
        </div>
        <main key={pathname} className="min-w-0 flex-1 px-3 py-4 sm:px-4 lg:px-6 lg:py-6">
          <Outlet />
        </main>
      </div>
      <div className="no-print">
        <BottomNav />
      </div>
    </div>
  )
}
