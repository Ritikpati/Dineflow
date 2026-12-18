import { useEffect, useState } from 'react'
import { supabase } from '../services/supabase'

type Row = Record<string, any>

const dayOf = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })

export default function MyOrders() {
  const [orders, setOrders] = useState<Row[]>([])
  const [note, setNote] = useState('Loading orders…')
  const [mode, setMode] = useState<'cart' | 'now'>('cart')

  useEffect(() => {
    const load = () =>
      supabase
        .from('food_orders')
        .select('*, restaurant_tables(table_number), food_order_items(food_name,quantity)')
        .order('created_at', { ascending: false })
        .then(({ data, error }) => {
          setOrders((data as Row[]) ?? [])
          setNote(error ? error.message : '')
        })
    load()
    const timer = setInterval(load, 10000)
    return () => clearInterval(timer)
  }, [])

  const cartOrders = orders.filter(o => !o.table_id)
  const nowOrders = orders.filter(o => o.table_id)
  const shown = mode === 'now' ? nowOrders : cartOrders

  const groups = shown.reduce<Record<string, Row[]>>((g, o) => {
    (g[dayOf(o.created_at)] ||= []).push(o)
    return g
  }, {})
  const days = Object.keys(groups).sort().reverse()

  const payment = (o: Row) =>
    o.payment_status === 'paid'
      ? <p className="text-green-400">✅ Payment successful</p>
      : o.payment_method === 'cod'
        ? <p className="text-orange-300">{o.table_id ? 'Pay cash at the table' : 'Pay cash on delivery'}</p>
        : <p className="text-orange-300">⏳ Waiting for payment confirmation</p>

  return (
    <div className="mx-auto max-w-4xl">
      <h1>My orders</h1>
      <div className="my-4 flex flex-wrap gap-2">
        <button className={mode === 'cart' ? 'btn' : 'card'} onClick={() => setMode('cart')}>
          🛒 Add to cart orders ({cartOrders.length})
        </button>
        <button className={mode === 'now' ? 'btn' : 'card'} onClick={() => setMode('now')}>
          🍽️ Order now · table ({nowOrders.length})
        </button>
      </div>

      <p role="status">{note || (!shown.length && 'No orders here yet.')}</p>

      {days.map(d => (
        <div key={d} className="mb-5">
          <p className="mb-2 text-lg font-bold text-orange-300">{d}</p>
          {groups[d].map(o => (
            <div key={o.id} className="card mb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b>{o.order_reference}</b>
                <span className="rounded-full bg-black/40 px-3 py-1 text-sm">{o.order_status}</span>
              </div>
              <p>₹{o.total_amount} · 🕒 {timeOf(o.created_at)}</p>
              {o.restaurant_tables && (
                <p className="font-bold text-orange-400">Table {o.restaurant_tables.table_number}</p>
              )}
              {!!o.food_order_items?.length && (
                <p className="text-sm text-stone-300">
                  {o.food_order_items.map((i: Row) => `${i.quantity} × ${i.food_name}`).join(', ')}
                </p>
              )}
              {payment(o)}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}