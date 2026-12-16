import { useEffect, useState, type FormEvent } from 'react'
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
    <>
      <h1>Welcome{p.full_name && `, ${p.full_name}`}</h1>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {counts.map(([l, n]) => <div key={l} className="card"><p className="text-2xl font-bold">{n}</p>{l}</div>)}
      </div>
      <h2>My profile</h2>
      <form onSubmit={save} className="max-w-sm space-y-3">
        <input className="field" aria-label="Full name" required value={p.full_name} onChange={e => setP({ ...p, full_name: e.target.value })} />
        <input className="field" aria-label="Phone" required value={p.phone} onChange={e => setP({ ...p, phone: e.target.value })} />
        <button className="btn">Save profile</button>
        <p role="status">{msg}</p>
      </form>
    </>
  )
}
