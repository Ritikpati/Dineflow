import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ORDER_STEPS, type Tone } from './shared'

/** Stagger helper: <div className="cd-rise" style={rise(2)}> */
export const rise = (i = 0) => ({ '--i': i }) as CSSProperties

const PATHS = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  orders: 'M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6',
  calendar: 'M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  logout: 'M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l5-5-5-5M15 12H3',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  fork: 'M7 3v8a2 2 0 002 2v8M11 3v8a2 2 0 01-2 2M17 21V3c-2 1-3.5 4-3.5 8h3.5',
  table: 'M4 9h16M6 9v10M18 9v10M3 9l1-4h16l1 4',
  clock: 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z',
  users: 'M16 20v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM21 20v-1a4 4 0 00-3-3.9M16 4.1a3.5 3.5 0 010 6.8',
  card: 'M3 7a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 10h18',
  pin: 'M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4z',
  search: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
  bell: 'M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8zM10 20a2 2 0 004 0',
  chevron: 'M6 9l6 6 6-6',
  gift: 'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7S10 3 8 3a2 2 0 000 4h4zM12 7s2-4 4-4a2 2 0 010 4h-4z',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  plus: 'M12 5v14M5 12h14',
}
export function Icon({ name, className = 'h-5 w-5' }: { name: keyof typeof PATHS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}

/** Round profile photo (public/profile.jpg). Falls back to the customer's initials if the picture is missing. */
export function Avatar({ initials, className = 'h-11 w-11 text-sm' }: { initials: string; className?: string }) {
  const [missing, setMissing] = useState(false)
  return missing
    ? <span className={`${className} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-300 font-bold text-stone-950`}>{initials}</span>
    : <img src="/profile.jpg" alt="Profile photo" onError={() => setMissing(true)} className={`${className} shrink-0 rounded-full bg-white object-cover object-top`} />
}

const TONES: Record<Tone, string> = {
  good: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30',
  warn: 'bg-amber-500/15 text-amber-300 ring-amber-400/30',
  bad: 'bg-red-500/15 text-red-300 ring-red-400/30',
  info: 'bg-sky-500/15 text-sky-300 ring-sky-400/30',
  neutral: 'bg-stone-500/20 text-stone-300 ring-stone-400/20',
}
export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${TONES[tone]}`}>{children}</span>
}

export function LiveDot({ label = 'Live' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium text-emerald-300">
      <span className="cd-live h-2 w-2 rounded-full bg-emerald-400" /> {label}
    </span>
  )
}

export function Skeletons({ count = 2, height = 'h-40' }: { count?: number; height?: string }) {
  return <div className="space-y-4" aria-busy="true" aria-label="Loading">{Array.from({ length: count }, (_, i) => <div key={i} className={`cd-skel ${height}`} />)}</div>
}

export function Empty({ icon, title, text, to, action }: { icon: keyof typeof PATHS; title: string; text: string; to?: string; action?: string }) {
  return (
    <div className="cd-glass cd-fade flex flex-col items-center px-6 py-12 text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-orange-500/15 text-orange-300"><Icon name={icon} className="h-7 w-7" /></span>
      <p className="cd-serif text-xl font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-stone-400">{text}</p>
      {to && action && <Link to={to} className="cd-btn mt-5">{action}</Link>}
    </div>
  )
}

export function PageHead({ title, sub, right }: { title: string; sub: string; right?: ReactNode }) {
  return (
    <div className="cd-rise mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs uppercase tracking-[.25em] text-orange-300">Customer dashboard</p>
        <h1 className="cd-h1 mt-1">{title}</h1>
        <p className="mt-1 text-stone-400">{sub}</p>
      </div>
      {right}
    </div>
  )
}

/** Live progress for one order: Received → Accepted → Preparing → Ready → Completed. */
export function OrderTracker({ status }: { status: string }) {
  if (status === 'cancelled')
    return <div className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">This order was cancelled.</div>
  const step = Math.max(0, ORDER_STEPS.findIndex(s => s.key === status))
  const done = status === 'served'
  const pct = (step / (ORDER_STEPS.length - 1)) * 100
  return (
    <div role="progressbar" aria-valuemin={1} aria-valuemax={ORDER_STEPS.length} aria-valuenow={step + 1} aria-label={`Order progress: ${ORDER_STEPS[step].label}`} className="relative pt-1">
      <div className="absolute left-[10%] right-[10%] top-[19px] h-0.5 rounded bg-white/10">
        <div className={`cd-fill h-full rounded ${done ? 'bg-emerald-400' : 'bg-gradient-to-r from-orange-500 to-amber-300'}`} style={{ width: `${pct}%` }} />
      </div>
      <ol className="relative grid grid-cols-5">
        {ORDER_STEPS.map((s, i) => {
          const past = i < step || done
          const now = i === step && !done
          return (
            <li key={s.key} className="flex flex-col items-center text-center">
              <span className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold transition-colors duration-500 ${
                past ? `border-transparent text-stone-950 ${done ? 'bg-emerald-400' : 'bg-orange-500'}` : now ? 'cd-now border-orange-400 bg-stone-900 text-orange-300' : 'border-white/15 bg-stone-900 text-stone-500'}`}>
                {past ? '✓' : i + 1}
              </span>
              <span className={`mt-2 text-[11px] leading-tight sm:text-xs ${now ? 'font-semibold text-orange-200' : past ? 'text-stone-300' : 'text-stone-500'}`}>{s.label}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
