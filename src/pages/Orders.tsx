import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/supabase'

export default function Orders({ userId }: { userId: string }) {
  const [rows, setRows] = useState<any[]>()
  const [error, setError] = useState('')
  const [round, setRound] = useState(0)
  useEffect(() => {
    supabase.from('food_orders').select('*').eq('customer_id', userId).order('created_at', { ascending: false })
      .then(res => { setRows(res.data ?? []); setError(res.error?.message ?? '') })
  }, [userId, round])
  useEffect(() => {
    const ch = supabase.channel(`my-orders-${userId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'food_orders', filter: `customer_id=eq.${userId}` }, () => setRound(r => r + 1))
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [userId])
  return (
    <div className="-m-4 min-h-screen bg-stone-950 bg-cover bg-fixed bg-center p-4 lg:-mx-8" style={{ backgroundImage: "linear-gradient(#0c0a0999,#0c0a09cc), url('/orders-bg.jpg')" }}>
    <div className="mx-auto max-w-3xl space-y-3">
      <h1>My orders</h1>
      {error && <p role="alert">{error}</p>}
      {!rows ? <p>Loading…</p> : !rows.length && !error && <p>No orders yet. <Link className="underline" to="/menu">See the menu</Link></p>}
      {rows?.map(o => <div key={o.id} className="card"><b>{o.order_reference}</b><p>₹{o.total_amount}, {o.order_status}</p><p className={o.payment_status === 'paid' ? 'text-green-400' : 'text-orange-300'}>{o.payment_status === 'paid' ? '✅ Payment successful' : o.payment_method === 'cod' ? 'Pay cash on delivery' : o.payment_status === 'failed' ? 'Payment failed' : '⏳ Waiting for payment confirmation'}</p></div>)}
    </div>
    </div>
  )
}
