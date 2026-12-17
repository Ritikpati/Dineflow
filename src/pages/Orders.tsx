import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/supabase'

export default function Orders({ userId }: { userId: string }) {
  const [rows, setRows] = useState<any[]>()
  const [error, setError] = useState('')
  useEffect(() => {
    supabase.from('food_orders').select('*').eq('customer_id', userId).order('created_at', { ascending: false })
      .then(res => { setRows(res.data ?? []); setError(res.error?.message ?? '') })
  }, [userId])
  return (
    <div className="-m-4 min-h-screen bg-stone-950 bg-cover bg-fixed bg-center p-4 lg:-mx-8" style={{ backgroundImage: "linear-gradient(#0c0a0999,#0c0a09cc), url('/orders-bg.jpg')" }}>
    <div className="mx-auto max-w-3xl space-y-3">
      <h1>My orders</h1>
      {error && <p role="alert">{error}</p>}
      {!rows ? <p>Loading…</p> : !rows.length && !error && <p>No orders yet. <Link className="underline" to="/menu">See the menu</Link></p>}
      {rows?.map(o => <div key={o.id} className="card"><b>{o.order_reference}</b><p>₹{o.total_amount}, {o.order_status}</p></div>)}
    </div>
    </div>
  )
}
