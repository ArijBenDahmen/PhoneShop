import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { mainNavItems, visibleMoreItems } from './navItems'
import { cn } from '../utils/cn'
import { useAuth } from '../app/AuthContext'
import { useAsync } from '../hooks/useAsync'
import { getUsers } from '../services/userService'
import { isOwner } from '../utils/permissions'

const teamTones = ['bg-[#dccfbc] text-navy', 'bg-[#a94819] text-white', 'bg-primary text-white', 'bg-[#e7e3da] text-navy']

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()
}

// téléphones reliés en réseau, au bas du menu
function NetworkArt() {
  return (
    <svg viewBox="0 0 200 110" className="mx-auto mt-auto w-44 shrink-0 pt-4 [@media(height<780px)]:hidden" fill="none" aria-hidden="true">
      <g stroke="#e59a74" strokeWidth="1.4" strokeDasharray="3 4">
        <path d="M34 62Q66 8 100 50" /><path d="M100 50Q136 4 168 60" /><path d="M34 62Q100 122 168 60" />
      </g>
      {[[34, 62, 0.8], [100, 50, 1.15], [168, 60, 0.8]].map(([x, y, scale]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
          <rect x="-13" y="-24" width="26" height="48" rx="5" fill="#00477a" stroke="#dccfbc" strokeWidth="1.5" />
          <rect x="-4" y="-20" width="8" height="2.5" rx="1.2" fill="#dccfbc" />
          <circle cy="2" r="4" fill="#c16333" />
        </g>
      ))}
    </svg>
  )
}

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const items = [...mainNavItems.filter((item) => item.to !== '/more'), ...visibleMoreItems(user)]
  const team = useAsync(() => (isOwner(user) ? getUsers() : null), [user?.id])
  const members = (team.data || []).filter((member) => member.active !== false)

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-30 bg-navy/60 transition-opacity lg:hidden',
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onCloseMobile}
      />

      <aside
        className={cn(
          'door fixed inset-y-0 start-0 z-40 flex w-60 flex-col overflow-hidden rounded-e-[2rem] transition-transform duration-200',
          'lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : 'max-lg:ltr:-translate-x-[120%] max-lg:rtl:translate-x-[120%]',
        )}
      >
        <div className="relative shrink-0 rounded-e-[2rem] bg-[#00253f] px-4 pt-6 pb-5 text-center shadow-[0_14px_24px_-10px_rgb(0_0_0/.55)]">
          <button
            type="button"
            className="absolute end-3 top-3 rounded-xl p-2 text-white/80 hover:bg-white/10 lg:hidden"
            onClick={onCloseMobile}
            aria-label={t('nav.closeMenu')}
          >
            <X size={18} />
          </button>
          <span className="mx-auto flex h-18 w-18 items-center justify-center rounded-full border-2 border-bloom p-1">
            <span className="font-display flex h-full w-full items-center justify-center rounded-full bg-[#dccfbc] text-xl font-semibold text-navy">
              {initials(user?.name || t('app.name'))}
            </span>
          </span>
          <p className="font-display mt-3 truncate font-semibold">{user?.name || t('app.name')}</p>
          <p className="truncate text-xs text-white/75">{user?.storeName || t('app.location')}</p>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto pt-6 pb-4">
          <nav className="ps-4">
            {items.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    cn(
                      'group flex h-11 items-center gap-3.5 ps-4 text-sm',
                      isActive ? 'tab font-semibold text-navy' : 'text-white/85 transition-colors hover:text-white',
                    )
                  }
                >
                  <Icon size={19} className="shrink-0 text-[#e59a74] transition-transform duration-200 group-hover:scale-115 group-[.tab]:text-bloom" />
                  <span>{t(`nav.${item.key}`)}</span>
                </NavLink>
              )
            })}
          </nav>

          {members.length ? (
            <div className="mt-6 px-8">
              <p className="mb-2 text-xs text-[#e59a74]">{t('nav.team')}</p>
              <div className="flex -space-x-2 rtl:space-x-reverse">
                {members.slice(0, 4).map((member, index) => (
                  <span
                    key={member.id}
                    title={member.name}
                    className={cn('flex h-8 w-8 items-center justify-center rounded-full border-2 border-navy text-[11px] font-semibold', teamTones[index])}
                  >
                    {initials(member.name)}
                  </span>
                ))}
                {members.length > 4 ? (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-navy bg-navy-soft text-[11px] font-semibold">+{members.length - 4}</span>
                ) : null}
              </div>
            </div>
          ) : null}

          <NetworkArt />
        </div>
      </aside>
    </>
  )
}
