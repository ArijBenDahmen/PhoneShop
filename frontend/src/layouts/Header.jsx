import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronDown, LogOut, Menu, Search, UserRound } from 'lucide-react'
import { useAuth } from '../app/AuthContext'
import { pageTitleKeys } from './navItems'
import { searchAll } from '../services/searchService'
import ConfirmDialog from '../components/ui/ConfirmDialog'

export default function Header({ onOpenMobile }) {
  const { t, i18n } = useTranslation()
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searchOpen, setSearchOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const searchRef = useRef(null)
  const profileRef = useRef(null)

  const titleKey = location.pathname.startsWith('/products/')
    ? 'pages.products.detailTitle'
    : location.pathname.startsWith('/sales/')
      ? 'pages.sales.detailTitle'
      : pageTitleKeys[location.pathname] || 'dashboard.title'

  useEffect(() => {
    let active = true
    const handle = setTimeout(async () => {
      if (query.trim().length < 2) {
        setResults([])
        return
      }
      try {
        const data = await searchAll(query)
        if (active) setResults(data)
      } catch {
        if (active) setResults([])
      }
    }, 180)
    return () => {
      active = false
      clearTimeout(handle)
    }
  }, [query])

  useEffect(() => {
    const onClick = (event) => {
      if (!searchRef.current?.contains(event.target)) setSearchOpen(false)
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
    <header className="sticky top-0 z-20 border-b border-line bg-surface/95">
      <div className="flex min-h-14 flex-wrap items-center gap-1.5 px-3 py-1.5 sm:min-h-16 sm:gap-3 sm:px-4 sm:py-2.5 lg:px-6">
        <button
          type="button"
          className="rounded-xl p-2 text-ink hover:bg-primary-soft lg:hidden"
          onClick={onOpenMobile}
          aria-label={t('nav.openMenu')}
        >
          <Menu size={20} />
        </button>

        <div className="min-w-0 max-lg:flex-1">
          <div id="page-title" className="peer" />
          <h1 className="font-display truncate py-1 text-xl font-semibold text-ink peer-[:not(:empty)]:hidden">{t(titleKey)}</h1>
        </div>
        <div className="hidden flex-1 max-xl:lg:block" />

        <div className="relative hidden md:block lg:me-auto lg:min-w-48 lg:max-w-md lg:flex-1" ref={searchRef}>
          <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setSearchOpen(true)
            }}
            onFocus={() => setSearchOpen(true)}
            placeholder={t('header.searchPlaceholder')}
            className="h-11 w-56 rounded-lg border border-line bg-side ps-9 pe-3 text-sm outline-none transition-colors focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/15 lg:w-full"
          />
          {searchOpen ? (
            <div className="absolute end-0 rise mt-2 w-80 rounded-xl border border-line bg-white p-2 shadow-lg">
              {query.trim().length < 2 ? (
                <p className="px-3 py-2 text-sm text-muted">{t('header.searchHint')}</p>
              ) : results.length === 0 ? (
                <p className="px-3 py-2 text-sm text-muted">{t('header.searchEmpty')}</p>
              ) : (
                results.map((item) => (
                  <Link
                    key={`${item.type}-${item.id}`}
                    to={item.href}
                    className="block rounded-lg px-3 py-2 hover:bg-soft"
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

        <div id="page-actions" className="flex flex-wrap gap-2 empty:hidden max-xl:order-last max-xl:w-full max-sm:[&>button]:grow" />

        <label className="hidden items-center gap-2 sm:flex">
          <span className="sr-only">{t('header.language')}</span>
          <select
            value={i18n.language}
            onChange={(event) => i18n.changeLanguage(event.target.value)}
            className="h-11 rounded-lg border border-line bg-side px-3 text-sm outline-none focus:border-primary"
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

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-soft"
            onClick={() => setProfileOpen((value) => !value)}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-white shadow-[0_3px_0_#0a153d]">
              <UserRound size={16} />
            </span>
            <span className="hidden text-start 2xl:block">
              <span className="block text-sm font-medium text-ink">{user?.name}</span>
              <span className="block text-xs text-muted">{user?.storeName || t('header.profile')}</span>
            </span>
            <ChevronDown size={16} className="hidden text-muted 2xl:block" />
          </button>
          {profileOpen ? (
            <div className="absolute end-0 rise mt-2 w-48 rounded-xl border border-line bg-white p-1 shadow-lg">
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
