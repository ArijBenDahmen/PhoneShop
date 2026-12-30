import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Bell, ChevronDown, LogOut, Menu, Search, UserRound } from 'lucide-react'
import { useAuth } from '../app/AuthContext'
import { pageTitleKeys } from './navItems'
import { searchAll } from '../services/searchService'
import { getNotifications, markAllNotificationsRead } from '../services/notificationService'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import { cn } from '../utils/cn'

export default function Header({ onOpenMobile }) {
  const { t, i18n } = useTranslation()
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searchOpen, setSearchOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const searchRef = useRef(null)
  const notifRef = useRef(null)
  const profileRef = useRef(null)

  const titleKey = location.pathname.startsWith('/products/')
    ? 'pages.products.detailTitle'
    : location.pathname.startsWith('/sales/')
      ? 'pages.sales.detailTitle'
      : location.pathname.startsWith('/clients/')
        ? 'pages.clients.detailTitle'
        : pageTitleKeys[location.pathname] || 'dashboard.title'
  const unreadCount = notifications.filter((item) => !item.read).length

  useEffect(() => {
    getNotifications()
      .then(setNotifications)
      .catch(() => setNotifications([]))
  }, [])

  useEffect(() => {
    const handle = setTimeout(async () => {
      if (query.trim().length < 2) {
        setResults([])
        return
      }
      try {
        const data = await searchAll(query)
        setResults(data)
      } catch {
        setResults([])
      }
    }, 180)
    return () => clearTimeout(handle)
  }, [query])

  useEffect(() => {
    const onClick = (event) => {
      if (!searchRef.current?.contains(event.target)) setSearchOpen(false)
      if (!notifRef.current?.contains(event.target)) setNotifOpen(false)
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const languageLabel = useMemo(
    () => (i18n.language === 'ar' ? t('header.arabic') : t('header.french')),
    [i18n.language, t],
  )

  const handleLogout = () => {
    logout()
    setLogoutOpen(false)
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="flex min-h-16 flex-wrap items-center gap-3 px-4 py-2.5 lg:px-6">
        <button
          type="button"
          className="rounded-2xl p-2 text-ink hover:bg-white lg:hidden"
          onClick={onOpenMobile}
          aria-label={t('nav.openMenu')}
        >
          <Menu size={20} />
        </button>

        <div className="min-w-0 max-lg:flex-1">
          <div id="page-title" className="peer" />
          <h1 className="truncate text-xl font-bold text-ink peer-[:not(:empty)]:hidden">{t(titleKey)}</h1>
        </div>
        <div className="hidden flex-1 max-xl:lg:block" />

        <div className="relative hidden md:block lg:min-w-48 lg:max-w-md lg:flex-1" ref={searchRef}>
          <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setSearchOpen(true)
            }}
            onFocus={() => setSearchOpen(true)}
            placeholder={t('header.searchPlaceholder')}
            className="h-11 w-56 rounded-lg border border-line bg-white ps-9 pe-3 text-sm outline-none focus:border-primary lg:w-full"
          />
          {searchOpen ? (
            <div className="absolute end-0 mt-2 w-80 rounded-xl border border-line bg-white p-2 shadow-lg">
              {query.trim().length < 2 ? (
                <p className="px-3 py-2 text-sm text-muted">{t('header.searchHint')}</p>
              ) : results.length === 0 ? (
                <p className="px-3 py-2 text-sm text-muted">{t('header.searchEmpty')}</p>
              ) : (
                results.map((item) => (
                  <Link
                    key={`${item.type}-${item.id}`}
                    to={item.href}
                    className="block rounded-lg px-3 py-2 hover:bg-slate-50"
                    onClick={() => {
                      setSearchOpen(false)
                      setQuery('')
                    }}
                  >
                    <p className="text-sm font-medium text-ink">{item.title}</p>
                    <p className="text-xs text-muted">
                      {t(`search.${item.type}`)} · {item.subtitle}
                    </p>
                  </Link>
                ))
              )}
            </div>
          ) : null}
        </div>

        <div id="page-actions" className="flex flex-wrap gap-2 empty:hidden max-xl:order-last max-xl:w-full" />

        <label className="hidden items-center gap-2 sm:flex">
          <span className="sr-only">{t('header.language')}</span>
          <select
            value={i18n.language}
            onChange={(event) => i18n.changeLanguage(event.target.value)}
            className="h-11 rounded-2xl border border-line bg-white/80 px-3 text-sm outline-none focus:border-primary"
            aria-label={t('header.language')}
          >
            <option value="fr">{t('header.french')}</option>
            <option value="ar">{t('header.arabic')}</option>
          </select>
        </label>
        <button
          type="button"
          className="rounded-2xl border border-line px-3 py-2 text-xs sm:hidden"
          onClick={() => i18n.changeLanguage(i18n.language === 'ar' ? 'fr' : 'ar')}
        >
          {languageLabel === t('header.arabic') ? 'FR' : 'ع'}
        </button>

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            className="relative rounded-lg p-2 text-ink hover:bg-slate-100"
            onClick={() => setNotifOpen((value) => !value)}
            aria-label={t('header.notifications')}
          >
            <Bell size={18} />
            {unreadCount > 0 ? (
              <span className="absolute end-1 top-1 h-2 w-2 rounded-full bg-danger" />
            ) : null}
          </button>
          {notifOpen ? (
            <div className="absolute end-0 mt-2 w-80 rounded-xl border border-line bg-white p-2 shadow-lg">
              <div className="mb-1 flex items-center justify-between px-2 py-1">
                <p className="text-sm font-medium">{t('header.notifications')}</p>
                <button
                  type="button"
                  className="text-xs text-primary"
                  onClick={async () => {
                    try {
                      const next = await markAllNotificationsRead()
                      setNotifications(next)
                    } catch {
                      setNotifications([])
                    }
                  }}
                >
                  {t('header.markAllRead')}
                </button>
              </div>
              {notifications.length === 0 ? (
                <p className="px-3 py-4 text-sm text-muted">{t('header.noNotifications')}</p>
              ) : (
                notifications.map((item) => (
                  <Link
                    key={item.id}
                    to={item.href}
                    className={cn('block rounded-lg px-3 py-2 hover:bg-slate-50', !item.read && 'bg-primary-soft')}
                    onClick={() => setNotifOpen(false)}
                  >
                    <p className="text-sm text-ink">{t(`notifications.${item.type}`, item.payload)}</p>
                  </Link>
                ))
              )}
            </div>
          ) : null}
        </div>

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-100"
            onClick={() => setProfileOpen((value) => !value)}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-navy text-white">
              <UserRound size={16} />
            </span>
            <span className="hidden text-start 2xl:block">
              <span className="block text-sm font-medium text-ink">{user?.name}</span>
              <span className="block text-xs text-muted">{user?.storeName || t('header.profile')}</span>
            </span>
            <ChevronDown size={16} className="hidden text-muted 2xl:block" />
          </button>
          {profileOpen ? (
            <div className="absolute end-0 mt-2 w-48 rounded-xl border border-line bg-white p-1 shadow-lg">
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger hover:bg-danger-soft"
                onClick={() => {
                  setProfileOpen(false)
                  setLogoutOpen(true)
                }}
              >
                <LogOut size={16} />
                {t('header.logout')}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        title={t('header.logoutConfirmTitle')}
        message={t('header.logoutConfirmMessage')}
        confirmLabel={t('header.logout')}
        tone="danger"
        onConfirm={handleLogout}
        onClose={() => setLogoutOpen(false)}
      />
    </header>
  )
}
