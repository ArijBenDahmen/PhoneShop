import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../utils/cn'
import { addDays, getLocale, toInputDate } from '../../utils/format'

function parse(value) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const arrowClass = 'flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/80 text-ink transition-colors hover:bg-primary-soft hover:text-primary'
const headerArrowClass = 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/30'

function cellClass(selected, current) {
  return cn(
    'flex items-center justify-center transition-all active:scale-95',
    selected ? 'accent shadow-none!' : current ? 'bg-primary-soft text-primary' : 'text-ink hover:bg-primary-soft hover:text-primary',
  )
}

function Arrow({ next, label, onClick }) {
  const Icon = next ? ChevronRight : ChevronLeft
  return (
    <button type="button" aria-label={label} onClick={onClick} className={arrowClass}>
      <Icon size={16} className="rtl:rotate-180" />
    </button>
  )
}

export default function PeriodPicker({ mode, value, onChange }) {
  const { t, i18n } = useTranslation()
  const locale = getLocale(i18n.language)
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const panelRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [view, setView] = useState('day')
  const [cursor, setCursor] = useState(() => parse(value))

  const selected = parse(value)
  const today = new Date()
  const isMonth = mode === 'month'
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const fmt = (date, options) => new Intl.DateTimeFormat(locale, options).format(date)
  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1)

  useEffect(() => {
    if (!open) return undefined
    panelRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const toggle = () => {
    setCursor(new Date(selected.getFullYear(), selected.getMonth(), 1))
    setView(mode)
    setOpen((current) => !current)
  }

  const pick = (date) => {
    onChange(toInputDate(date))
    setOpen(false)
    triggerRef.current?.focus()
  }

  const step = (delta) => {
    const next = isMonth ? new Date(selected.getFullYear(), selected.getMonth() + delta, 1) : addDays(selected, delta)
    onChange(toInputDate(next))
    setOpen(false)
  }

  const move = (delta) => {
    setCursor(view === 'day' ? new Date(year, month + delta, 1) : new Date(year + delta, month, 1))
  }

  const sameMonth = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
  const sameDay = (a, b) => sameMonth(a, b) && a.getDate() === b.getDate()
  const now = isMonth ? new Date(today.getFullYear(), today.getMonth(), 1) : today

  const title = capitalize(fmt(selected, isMonth
    ? { month: 'long', year: 'numeric' }
    : { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))

  // la semaine commence le lundi
  const offset = (new Date(year, month, 1).getDay() + 6) % 7
  const cells = Math.ceil((offset + new Date(year, month + 1, 0).getDate()) / 7) * 7
  const days = Array.from({ length: cells }, (_, index) => new Date(year, month, index - offset + 1))
  const weekdays = Array.from({ length: 7 }, (_, index) =>
    fmt(new Date(2024, 0, index + 1), { weekday: i18n.language === 'ar' ? 'narrow' : 'short' }).replace('.', ''))

  return (
    <div ref={rootRef} className="relative w-fit max-w-full">
      <div className="flex items-center gap-1 rounded-full bg-surface p-1">
        <Arrow label={t('report.previous')} onClick={() => step(-1)} />
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={toggle}
          className="flex h-8 min-w-40 items-center justify-center gap-2 rounded-full px-2 transition-colors hover:bg-white/60"
        >
          <CalendarDays size={15} className="shrink-0 text-primary" />
          <span className="truncate text-sm font-bold text-ink">{title}</span>
          <ChevronDown size={14} className={cn('shrink-0 text-muted transition-transform', open && 'rotate-180')} />
        </button>
        <Arrow next label={t('report.next')} onClick={() => step(1)} />
      </div>

      {open ? (
        <div
          ref={panelRef}
          role="dialog"
          aria-label={t('report.date')}
          className="rise absolute start-0 top-full z-20 mt-1.5 w-64 scroll-mb-28 overflow-hidden rounded-2xl border border-white bg-[#fffdfb] shadow-[0_16px_40px_rgb(82_45_60/0.22)]"
        >
          <div className="flex items-center justify-between gap-1 bg-[linear-gradient(120deg,#2b1f33,#6d2f43_55%,#b8461f)] px-2.5 py-2 text-white">
            <button type="button" aria-label={t('report.previous')} onClick={() => move(-1)} className={headerArrowClass}>
              <ChevronLeft size={15} className="rtl:rotate-180" />
            </button>
            {view === 'day' ? (
              <button type="button" onClick={() => setView('month')} className="flex items-center gap-1 rounded-full px-2 py-1 transition-colors hover:bg-white/15">
                <span className="text-sm font-bold">{capitalize(fmt(cursor, { month: 'long', year: 'numeric' }))}</span>
                <ChevronDown size={13} />
              </button>
            ) : (
              <span className="text-sm font-bold" aria-live="polite">{year}</span>
            )}
            <button type="button" aria-label={t('report.next')} onClick={() => move(1)} className={headerArrowClass}>
              <ChevronRight size={15} className="rtl:rotate-180" />
            </button>
          </div>

          <div className="p-2.5">
            {view === 'day' ? (
              <div className="grid grid-cols-7 gap-0.5">
                {weekdays.map((name, index) => (
                  <span key={index} className="pb-1 text-center text-[10px] font-bold capitalize text-muted">{name}</span>
                ))}
                {days.map((date) => {
                  const active = sameDay(date, selected)
                  const outside = date.getMonth() !== month
                  return (
                    <button
                      key={toInputDate(date)}
                      type="button"
                      aria-pressed={active}
                      aria-label={fmt(date, { dateStyle: 'full' })}
                      onClick={() => pick(date)}
                      className={cn(cellClass(active, sameDay(date, today)), 'h-8 rounded-lg', outside && !active && 'opacity-40')}
                    >
                      <span className="text-xs font-semibold">{date.getDate()}</span>
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {Array.from({ length: 12 }, (_, index) => {
                  const date = new Date(year, index, 1)
                  const active = sameMonth(date, selected)
                  return (
                    <button
                      key={index}
                      type="button"
                      aria-pressed={active}
                      aria-label={fmt(date, { month: 'long', year: 'numeric' })}
                      onClick={() => {
                        if (isMonth) pick(date)
                        else {
                          setCursor(date)
                          setView('day')
                        }
                      }}
                      className={cn(cellClass(active, sameMonth(date, today)), 'h-9 rounded-lg', !active && !sameMonth(date, today) && 'bg-canvas')}
                    >
                      <span className="text-xs font-semibold">{capitalize(fmt(date, { month: 'short' }))}</span>
                    </button>
                  )
                })}
              </div>
            )}

            <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2">
              <button type="button" onClick={() => pick(now)} className="flex rounded-full bg-primary-soft px-3 py-1 text-primary transition-colors hover:bg-primary hover:text-white">
                <span className="text-xs font-bold">{t(isMonth ? 'report.thisMonth' : 'report.today')}</span>
              </button>
              <button type="button" onClick={() => { setOpen(false); triggerRef.current?.focus() }} className="flex rounded-full px-3 py-1 text-muted transition-colors hover:bg-canvas">
                <span className="text-xs font-semibold">{t('common.close')}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
