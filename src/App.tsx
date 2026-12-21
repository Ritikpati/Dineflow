import Admin from './pages/Admin'
import { useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './services/supabase'
import Logo from './components/Logo'
import InstallApp from './components/InstallApp'
import Book from './pages/Book'
import Home from './pages/Home'
import Menu from './pages/Menu'
import CustomerLayout from './customer/CustomerLayout'
import CustomerDashboard from './customer/CustomerDashboard'
import CustomerOrders from './customer/CustomerOrders'
import CustomerBookings from './customer/CustomerBookings'
import CustomerProfile from './customer/CustomerProfile'
import { Login, Register, Reset } from './pages/Auth'

export default function App() {
  const [session, setSession] = useState<Session | null>()
  const go = useNavigate()
  const { pathname } = useLocation()
  const bare = ['/login', '/register', '/reset'].includes(useLocation().pathname)
  const customerArea = pathname.startsWith('/customer')
  useEffect(() => {
    // A table QR code opens /menu?table=<id>. Remember it, because login may redirect away first.
    const t = new URLSearchParams(window.location.search).get('table')
    if (t && /^[0-9a-f-]{36}$/i.test(t)) localStorage.setItem('dineflow_table', t)
  }, [])
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') go('/reset')
    })
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return <p className="p-6">Loading…</p>
  return (
    <>
      {pathname === '/' && <InstallApp />}
      {!bare && !customerArea && window.location.pathname !== '/admin' && <nav className="flex flex-wrap items-center gap-4 border-b border-stone-700 p-4">
        <Link to="/" className="mr-auto"><Logo /></Link>
        {session ? <>
          <Link to="/customer/dashboard">Dashboard</Link>
          <button onClick={async () => { await supabase.auth.signOut(); go('/') }}>Logout</button>
        </> : <><Link to="/">Home</Link><Link to="/login">Login</Link><Link to="/register">Register</Link></>}
      </nav>}
      <main className={bare || customerArea ? '' : 'w-full p-4 lg:px-8'}>
        <div key={pathname} className="page-enter">
        <Routes>
          <Route path="/" element={<Home loggedIn={!!session} />} />
          <Route path="/menu" element={session ? <Menu /> : <Navigate to="/login" />} />
          <Route path="/login" element={session ? <Navigate to="/customer/dashboard" replace /> : <Login />} />
          <Route path="/register" element={session ? <Navigate to="/customer/dashboard" replace /> : <Register />} />
          <Route path="/reset" element={<Reset />} />
          {/* Customer area: its own layout, guarded by login (and by Supabase RLS on every query) */}
          <Route path="/customer" element={session ? <CustomerLayout userId={session.user.id} /> : <Navigate to="/login" replace />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<CustomerDashboard />} />
            <Route path="orders" element={<CustomerOrders />} />
            <Route path="bookings" element={<CustomerBookings />} />
            <Route path="profile" element={<CustomerProfile />} />
          </Route>
          {/* Old customer URLs keep working */}
          <Route path="/dashboard" element={<Navigate to="/customer/dashboard" replace />} />
          <Route path="/book" element={session ? <Book /> : <Navigate to="/login" />} />
          <Route path="/bookings" element={<Navigate to="/customer/bookings" replace />} />
          <Route path="/orders" element={<Navigate to="/customer/orders" replace />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
        </div>
      </main>
    </>
  )
}