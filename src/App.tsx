import Admin from './pages/Admin'
import { useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './services/supabase'
import Logo from './components/Logo'
import Book, { Bookings } from './pages/Book'
import Orders from './pages/Orders'
import Home from './pages/Home'
import Menu from './pages/Menu'
import Dashboard from './pages/Dashboard'
import { Login, Register, Reset } from './pages/Auth'

export default function App() {
  const [session, setSession] = useState<Session | null>()
  const go = useNavigate()
  const { pathname } = useLocation()
  const bare = ['/login', '/register', '/reset'].includes(useLocation().pathname)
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
      {!bare && window.location.pathname !== '/admin' && <nav className="flex flex-wrap items-center gap-4 border-b border-stone-700 p-4">
        <Link to="/" className="mr-auto"><Logo /></Link>
        {session ? <>
          <Link to="/dashboard">Dashboard</Link>
          <button onClick={async () => { await supabase.auth.signOut(); go('/') }}>Logout</button>
        </> : <><Link to="/">Home</Link><Link to="/login">Login</Link><Link to="/register">Register</Link></>}
      </nav>}
      <main className={bare ? '' : 'w-full p-4 lg:px-8'}>
        <div key={pathname} className="page-enter">
        <Routes>
          <Route path="/" element={<Home loggedIn={!!session} />} />
          <Route path="/menu" element={session ? <Menu /> : <Navigate to="/login" />} />
          <Route path="/login" element={session ? <Navigate to="/dashboard" /> : <Login />} />
          <Route path="/register" element={session ? <Navigate to="/dashboard" /> : <Register />} />
          <Route path="/reset" element={<Reset />} />
          <Route path="/dashboard" element={session ? <Dashboard userId={session.user.id} /> : <Navigate to="/login" />} />
          <Route path="/book" element={session ? <Book /> : <Navigate to="/login" />} />
          <Route path="/bookings" element={session ? <Bookings /> : <Navigate to="/login" />} />
          <Route path="/orders" element={session ? <Orders userId={session.user.id} /> : <Navigate to="/login" />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
        </div>
      </main>
    </>
  )
}