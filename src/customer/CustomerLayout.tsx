import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabase'
import Logo from '../components/Logo'
import { Icon } from './ui'
import type { CustomerCtx, Profile } from './shared'
import './customer.css'

const NAV = [
  { to: '/customer/dashboard', label: 'Dashboard', icon: 'home' },
  { to: '/customer/orders', label: 'My Orders', icon: 'orders' },
  { to: '/customer/bookings', label: 'My Bookings', icon: 'calendar' },
  { to: '/customer/profile', label: 'Profile', icon: 'user' },
] as const

export default function CustomerLayout({ userId }: { userId: string }) {
  const go = useNavigate()
  const [profile, setProfile] = useState<Profile | null>()
  const [failed, setFailed] = useState('')

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('profiles')
      .select('full_name,email,phone,role,is_active,created_at').eq('id', userId).single()
    if (error || !data) { setFailed(error?.message ?? 'Profile not found.'); setProfile(null) } else { setFailed(''); setProfile(data as Profile) }
  }, [userId])
  useEffect(() => { load() }, [load])
  useEffect(() => { if (profile && !profile.is_active) supabase.auth.signOut() }, [profile])

  const logout = async () => { await supabase.auth.signOut(); go('/') }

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
    `group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${isActive ? 'bg-gradient-to-r from-orange-500/25 to-amber-400/10 text-orange-200 ring-1 ring-orange-400/30' : 'text-stone-400 hover:bg-white/5 hover:text-amber-50'}`
  const tab = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${isActive ? 'text-orange-300' : 'text-stone-500'}`

  return (
    <div className="cd-root min-h-screen bg-stone-950 text-amber-50 lg:pl-72">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-white/5 bg-stone-950 p-5 lg:flex">
        <Link to="/customer/dashboard" className="mb-8 mt-1 px-2"><Logo /></Link>
        <nav className="space-y-1.5" aria-label="Customer navigation">
          {NAV.map(n => <NavLink key={n.to} to={n.to} className={link}><Icon name={n.icon} />{n.label}</NavLink>)}
        </nav>
        <div className="mt-auto space-y-3">
          <div className="cd-glass flex items-center gap-3 !rounded-2xl p-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-300 font-bold text-stone-950">{initials}</span>
            <div className="min-w-0"><p className="truncate font-semibold">{profile.full_name || first}</p><p className="truncate text-xs text-stone-400">{profile.email}</p></div>
          </div>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-stone-400 hover:bg-red-500/10 hover:text-red-300"><Icon name="logout" />Logout</button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/5 bg-stone-950/85 px-4 py-2 backdrop-blur lg:hidden">
        <Link to="/customer/dashboard"><Logo /></Link>
        <Link to="/customer/profile" aria-label="Profile" className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-300 text-sm font-bold text-stone-950">{initials}</Link>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 lg:px-10 lg:pb-14 lg:pt-10">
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
