import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Admin from './Admin'
import { supabase } from '../services/supabase'

export default function Dashboard({ userId }: { userId: string }) {
  const [name, setName] = useState('')
  const [admin, setAdmin] = useState<boolean>()

  useEffect(() => {
    supabase.from('admin_users').select('id').eq('id', userId).maybeSingle()
      .then(({ data }) => setAdmin(!!data))
  }, [userId])

  useEffect(() => {
    supabase.from('profiles').select('full_name').eq('id', userId).single()
      .then(({ data }) => setName(data?.full_name ?? ''))
  }, [userId])

  if (admin === undefined) return <p>Loading…</p>
  if (admin) return <Admin />

  return (
    <div className="relative isolate min-h-screen">
      {/* Background image */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/dashboard-bg.png')" }}
      />
      {/* Dark overlay for readability */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-b from-black/70 via-black/60 to-black/80"
      />

      {/* Content */}
      <div className="relative p-4 text-stone-100">
        <h1>Welcome back{name && `, ${name.split(' ')[0]}`}!</h1>
        <p className="mt-2 text-lg">Your dining experience starts here.</p>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {[['/menu', 'order-food', 'Order Food', 'Explore the menu and add your favourite dishes.', 'Order'],
            ['/book', 'book-table', 'Book a Table', 'Choose your date, time and table.', 'Reserve'],
            ['/orders', 'my-orders', 'My Orders', 'See your food orders and history.', 'Track']].map(([to, img, title, text, action]) => (
            <Link
              key={to}
              to={to}
              className="rounded-2xl border border-stone-700/70 bg-black/60 p-3 backdrop-blur-sm transition hover:border-amber-500/60"
            >
              <div className="aspect-[5/4] overflow-hidden rounded-xl bg-stone-800">
                <img
                  src={`/${img}.jpg`}
                  alt=""
                  className="h-full w-full object-cover"
                  onError={e => { e.currentTarget.style.display = 'none' }}
                />
              </div>
              <h3 className="mt-3 text-xl font-bold">{title}</h3>
              <p className="my-2 text-sm text-stone-300">{text}</p>
              <span className="rounded-full bg-green-950 px-3 py-1 text-sm text-green-400">{action}</span>
            </Link>
          ))}
        </div>

      </div>
    </div>
  )
}