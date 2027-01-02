import { useMemo, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../app/AuthContext'
import Phone3D from '../components/three/Phone3D'
import { drawWelcome } from '../components/three/screens'

export default function AuthLayout() {
  const { isAuthenticated, user } = useAuth()
  const { t } = useTranslation()
  const name = t('app.name')
  const screen = useMemo(() => drawWelcome(name), [name])
  const [open, setOpen] = useState(1)

  if (isAuthenticated) {
    if (user?.mustChangePassword) return <Navigate to="/change-password" replace />
    if (user?.role === 'superadmin') return <Navigate to="/superadmin" replace />
    return <Navigate to="/" replace />
  }

  return (
    <div className="grid min-h-dvh bg-surface max-lg:grid-rows-[auto_1fr] lg:grid-cols-[1.15fr_0.85fr]">
      <aside className="hero relative flex flex-col overflow-hidden rounded-none! px-5 pt-5 max-lg:h-80 lg:px-12 lg:py-10">
        <div className="relative z-10">
          <h1 className="font-display text-3xl font-semibold lg:text-6xl">{t('app.name')}</h1>
          <p className="mt-1 max-w-md text-sm text-white/85 lg:mt-3 lg:text-lg">{t('app.tagline')}</p>
        </div>
        <div className="min-h-0 flex-1 lg:absolute lg:inset-0 lg:pt-36 lg:pb-16">
          <Phone3D draw={screen} open={open} turn={-0.78} tilt={0.2} idle label={t('auth.phoneLabel')} />
        </div>
        <p className="relative z-10 mt-auto max-w-md text-sm text-white/80 max-lg:hidden">{t('auth.multiHint')}</p>
      </aside>
      <main className="flex items-start justify-center px-4 py-6 lg:items-center lg:py-10">
        <div className="w-full max-w-md">
          <Outlet context={setOpen} />
        </div>
      </main>
    </div>
  )
}
