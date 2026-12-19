import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabase'
import Logo from '../components/Logo'
import { Avatar, Icon } from './ui'
import { fmtStamp, type CustomerCtx, type Profile } from './shared'
import './customer.css'

const NAV = [
  { to: '/customer/dashboard', label: 'Dashboard', icon: 'home' },
  { to: '/customer/orders', label: 'My Orders', icon: 'orders' },
  { to: '/customer/bookings', label: 'My Bookings', icon: 'calendar' },
  { to: '/customer/profile', label: 'Profile', icon: 'user' },
] as const

type Note = { id: string; title: string; message: string; is_read: boolean; created_at: string }

/** Bell with an unread badge and a small dropdown of the latest notifications (own rows only; RLS enforces it too). */
function Bell({ userId }: { userId: string }) {
  const [rows, setRows] = useState<Note[]>([])
  const [open, setOpen] = useState(false)
  const load = useCallback(() => {
    supabase.from('notifications').select('id,title,message,is_read,created_at').eq('customer_id', userId)
      .order('created_at', { ascending: false }).limit(8)
      .then(({ data }) => setRows((data as Note[]) ?? []))
  }, [userId])
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t) }, [load])
  const unread = rows.filter(r => !r.is_read).length
  const toggle = async () => {
    const next = !open
    setOpen(next)
    if (next && unread) {
      await supabase.from('notifications').update({ is_read: true }).eq('customer_id', userId).eq('is_read', false)
      // keep the badge until the dropdown closes so the customer can see what was new
    } else if (!next) load()
  }
  return (
    <div className="relative">
      <button onClick={toggle} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open}
        className="relative flex h-11 w-11 items-center justify-center rounded-full text-stone-300 hover:bg-white/5 hover:text-amber-50">
        <Icon name="bell" className="h-6 w-6" />
        {unread > 0 && <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="cd-pop cd-glass absolute right-0 top-12 z-40 w-80 !bg-stone-900 p-3 shadow-2xl shadow-black/60">
          <p className="px-2 pb-2 text-sm font-semibold text-orange-200">Notifications</p>
          {rows.length === 0 ? <p className="px-2 py-4 text-sm text-stone-400">You’re all caught up.</p> : (
            <ul className="max-h-80 space-y-1 overflow-auto">
              {rows.map(n => (
                <li key={n.id} className="rounded-xl px-3 py-2 hover:bg-white/5">
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="text-xs text-stone-400">{n.message}</p>
                  <p className="mt-1 text-[11px] text-stone-500">{fmtStamp(n.created_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

export default function CustomerLayout({ userId }: { userId: string }) {
  const go = useNavigate()
  const [profile, setProfile] = useState<Profile | null>()
  const [failed, setFailed] = useState('')
  const [q, setQ] = useState('')

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('profiles')
      .select('full_name,email,phone,role,is_active,created_at').eq('id', userId).single()
    if (error || !data) { setFailed(error?.message ?? 'Profile not found.'); setProfile(null) } else { setFailed(''); setProfile(data as Profile) }
  }, [userId])
  useEffect(() => { load() }, [load])
  useEffect(() => { if (profile && !profile.is_active) supabase.auth.signOut() }, [profile])

  const logout = async () => { await supabase.auth.signOut(); go('/') }
  const search = (e: FormEvent) => { e.preventDefault(); go(q.trim() ? `/menu?q=${encodeURIComponent(q.trim())}` : '/menu') }

  if (profile === undefined)
    return <div className="cd-root grid min-h-screen place-items-center bg-stone-950 text-amber-50"><div className="cd-skel h-16 w-16 !rounded-full" aria-label="Loading" /></div>

  if (profile === null)
    return (
      <div className="cd-root grid min-h-screen place-items-center bg-stone-950 p-6 text-amber-50">
        <div className="cd-glass max-w-md p-8 text-center">
          <p className="cd-serif text-2xl">We couldn’t load your account</p>
          <p className="my-3 text-sm text-stone-400">{failed}</p>
          <div className="flex justify-center gap-3"><button className="cd-btn" onClick={load}>Try again</button><button className="cd-btn-ghost" onClick={logout}>Logout</button></div>
        </div>
      </div>
    )

  // Admins have their own console; the customer area is never shown to them.
  if (profile.role === 'admin') return <Navigate to="/admin" replace />

  if (!profile.is_active)
    return (
      <div className="cd-root grid min-h-screen place-items-center bg-stone-950 p-6 text-amber-50">
        <div className="cd-glass max-w-md p-8 text-center">
          <p className="cd-serif text-2xl">Account disabled</p>
          <p className="my-3 text-sm text-stone-400">Please contact the restaurant for help.</p>
          <Link to="/" className="cd-btn">Back to home</Link>
        </div>
      </div>
    )

  const first = profile.full_name.trim().split(' ')[0] || 'Guest'
  const initials = (profile.full_name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('') || first[0]).toUpperCase()
  const ctx: CustomerCtx = { userId, profile, refreshProfile: load }

  const link = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${isActive ? 'bg-gradient-to-r from-orange-600 to-orange-500 text-white shadow-lg shadow-orange-900/40' : 'text-stone-300 hover:bg-white/5 hover:text-amber-50'}`
  const tab = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${isActive ? 'text-orange-300' : 'text-stone-500'}`

  return (
    <div className="cd-root min-h-screen bg-stone-950 text-amber-50 lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-orange-500/20 bg-stone-950 p-5 lg:flex">
        <Link to="/customer/dashboard" className="mb-8 mt-1 px-2"><Logo /></Link>
        <nav className="space-y-1.5" aria-label="Customer navigation">
          {NAV.map(n => <NavLink key={n.to} to={n.to} className={link}><Icon name={n.icon} />{n.label}</NavLink>)}
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-stone-300 hover:bg-red-500/10 hover:text-red-300"><Icon name="logout" />Logout</button>
        </nav>
        <Link to="/menu" className="group relative mt-auto block h-56 overflow-hidden rounded-2xl border border-orange-400/30 bg-stone-900">
          <img src="/book-bg.jpg" alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110" onError={e => { e.currentTarget.style.display = 'none' }} />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/60 to-stone-950/30" />
          <div className="relative flex h-full flex-col items-center justify-center p-4 text-center">
            <Icon name="fork" className="mb-3 h-9 w-9 text-orange-300" />
            <p className="cd-serif text-lg font-bold leading-tight">Dine Better<br />Live Happier</p>
            <span className="mt-3 h-px w-10 bg-orange-400/70" />
          </div>
        </Link>
      </aside>

      {/* Desktop top bar: search, notifications, profile */}
      <div className="sticky top-0 z-20 hidden items-center gap-4 border-b border-white/5 bg-stone-950/85 px-10 py-3 backdrop-blur lg:flex">
        <form onSubmit={search} role="search" className="relative max-w-xl flex-1">
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
          <input value={q} onChange={e => setQ(e.target.value)} aria-label="Search for dishes" placeholder="Search for delicious dishes..."
            className="w-full rounded-full border border-orange-500/25 bg-white/5 py-3 pl-12 pr-4 text-sm text-amber-50 placeholder:text-stone-500 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-400/25" />
        </form>
        <div className="ml-auto flex items-center gap-2">
          <Bell userId={userId} />
          <Link to="/customer/profile" className="flex items-center gap-3 rounded-full py-1 pl-1 pr-3 hover:bg-white/5">
            <Avatar initials={initials} className="h-11 w-11 text-sm" />
            <span className="font-semibold">{first}</span>
            <Icon name="chevron" className="h-4 w-4 text-stone-400" />
          </Link>
        </div>
      </div>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/5 bg-stone-950/85 px-4 py-2 backdrop-blur lg:hidden">
        <Link to="/customer/dashboard"><Logo /></Link>
        <div className="flex items-center gap-1">
          <Bell userId={userId} />
          <Link to="/customer/profile" aria-label="Profile" className="rounded-full ring-2 ring-orange-400/60"><Avatar initials={initials} className="h-10 w-10 text-sm" /></Link>
        </div>
      </header>

      <main className="mx-auto max-w-[88rem] px-4 pb-28 pt-6 lg:px-10 lg:pb-14 lg:pt-8">
        <Outlet context={ctx} />
      </main>

      {/* Mobile bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-white/10 bg-stone-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Customer navigation">
        {NAV.map(n => <NavLink key={n.to} to={n.to} className={tab}><Icon name={n.icon} className="h-5 w-5" /><span>{n.label.replace('My ', '')}</span></NavLink>)}
        <button onClick={logout} className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-stone-500"><Icon name="logout" className="h-5 w-5" /><span>Logout</span></button>
      </nav>
    </div>
  )
}
