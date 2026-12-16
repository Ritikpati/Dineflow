import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/supabase'

export default function Dashboard({ userId }: { userId: string }) {
  const [p, setP] = useState({ full_name: '', phone: '' })
  const [counts, setCounts] = useState<[string, number][]>([])
  const [msg, setMsg] = useState('')

  useEffect(() => {
    supabase.from('profiles').select('full_name,phone').eq('id', userId).single()
      .then(({ data, error }) => data ? setP({ full_name: data.full_name, phone: data.phone ?? '' }) : setMsg(error.message))
    const count = async (label: string, table: string, status?: [string, string]) => {
      let q = supabase.from(table).select('*', { count: 'exact', head: true }).eq('customer_id', userId)
      if (status) q = q.eq(...status)
      return [label, (await q).count ?? 0] as [string, number]
    }
    Promise.all([
      count('Total reservations', 'table_bookings'),
      count('Completed reservations', 'table_bookings', ['booking_status', 'completed']),
      count('Cancelled reservations', 'table_bookings', ['booking_status', 'cancelled']),
      count('Food orders', 'food_orders'),
    ]).then(setCounts)
  }, [userId])

  async function save(e: FormEvent) {
    e.preventDefault()
    const { error } = await supabase.from('profiles').update(p).eq('id', userId)
    setMsg(error ? error.message : 'Profile saved.')
  }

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
        <h1>Welcome back{p.full_name && `, ${p.full_name.split(' ')[0]}`}!</h1>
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

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {counts.map(([l, n]) => (
            <div key={l} className="card bg-black/60 backdrop-blur-sm">
              <p className="text-2xl font-bold">{n}</p>
              {l}
            </div>
          ))}
        </div>

        <Link to="/bookings" className="btn mt-4 inline-block">My Bookings</Link>

        <h2>My profile</h2>
        <form onSubmit={save} className="max-w-sm space-y-3">
          <input
            className="field"
            aria-label="Full name"
            required
            value={p.full_name}
            onChange={e => setP({ ...p, full_name: e.target.value })}
          />
          <input
            className="field"
            aria-label="Phone"
            required
            value={p.phone}
            onChange={e => setP({ ...p, phone: e.target.value })}
          />
          <button className="btn">Save profile</button>
          <p role="status">{msg}</p>
        </form>
      </div>
    </div>
  )
}