import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/supabase'

const STEPS = ['pending', 'confirmed', 'preparing', 'ready', 'served']
const LABEL: Record<string, string> = {
  pending: '🕒 Order received',
  confirmed: '✅ Accepted',
  preparing: '👨‍🍳 Preparing your food',
  ready: '🍽️ Ready',
  served: '✔️ Completed',
  cancelled: '❌ Cancelled',
}
const COLOR: Record<string, string> = {
  pending: 'bg-stone-700 text-stone-100',
  confirmed: 'bg-blue-600 text-white',
  preparing: 'bg-orange-500 text-black',
  ready: 'bg-yellow-400 text-black',
  served: 'bg-green-600 text-white',
  cancelled: 'bg-red-600 text-white',
}

export default function Orders({ userId }: { userId: string }) {
  const [rows, setRows] = useState<any[]>()
  const [error, setError] = useState('')
  const [round, setRound] = useState(0)
  const [mode, setMode] = useState<'cart' | 'now'>('cart')
  useEffect(() => {
    supabase.from('food_orders').select('*, restaurant_tables(table_number)').eq('customer_id', userId).order('created_at', { ascending: false })
      .then(res => { setRows(res.data ?? []); setError(res.error?.message ?? '') })
  }, [userId, round])
  useEffect(() => {
    const ch = supabase.channel(`my-orders-${userId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'food_orders', filter: `customer_id=eq.${userId}` }, () => setRound(r => r + 1))
      .subscribe()
    const timer = setInterval(() => setRound(r => r + 1), 10000) // fallback if realtime is not enabled
    return () => { clearInterval(timer); supabase.removeChannel(ch) }
  }, [userId])
  const cartRows = rows?.filter(o => !o.table_id) ?? []
  const nowRows = rows?.filter(o => o.table_id) ?? []
  const shown = mode === 'now' ? nowRows : cartRows
  const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
  return (
    <div className="-m-4 min-h-screen bg-stone-950 bg-cover bg-fixed bg-center p-4 lg:-mx-8" style={{ backgroundImage: "linear-gradient(#0c0a0999,#0c0a09cc), url('/orders-bg.jpg')" }}>
    <div className="mx-auto max-w-3xl space-y-3">
      <h1>My orders</h1>
      <div className="flex flex-wrap gap-2">
        <button className={mode === 'cart' ? 'btn' : 'card'} onClick={() => setMode('cart')}>🛒 Add to cart ({cartRows.length})</button>
        <button className={mode === 'now' ? 'btn' : 'card'} onClick={() => setMode('now')}>🍽️ Order now ({nowRows.length})</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!rows ? <p>Loading…</p> : !shown.length && !error && <p>No orders here yet. <Link className="underline" to="/menu">See the menu</Link></p>}
      {shown.map(o => {
        const step = STEPS.indexOf(o.order_status)
        return <div key={o.id} className="card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <b>{o.order_reference}</b>
            <span className={`rounded-full px-3 py-1 text-sm font-bold ${COLOR[o.order_status] ?? 'bg-stone-700'}`}>{LABEL[o.order_status] ?? o.order_status}</span>
          </div>
          {o.restaurant_tables && <p className="font-bold text-orange-400">Table {o.restaurant_tables.table_number}</p>}
          <p>₹{o.total_amount}</p>
          <p className="text-sm text-stone-300">🕒 {when(o.created_at)}</p>
          {step >= 0 && <div className="my-2 flex gap-1" aria-hidden="true">
            {STEPS.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-orange-500' : 'bg-stone-700'}`} />)}
          </div>}
          <p className={o.payment_status === 'paid' ? 'text-green-400' : 'text-orange-300'}>{o.payment_status === 'paid' ? '✅ Payment successful' : o.payment_method === 'cod' ? (o.table_id ? 'Pay cash at the table' : 'Pay cash on delivery') : o.payment_status === 'failed' ? 'Payment failed' : '⏳ Waiting for payment confirmation'}</p>
        </div>
      })}
    </div>
    </div>
  )
}