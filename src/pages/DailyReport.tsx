import { useEffect, useState } from 'react'
import { supabase } from '../services/supabase'

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
const sum = (rows: any[], key: string) => rows.reduce((t, r) => t + Number(r[key]), 0)

export default function DailyReport() {
  const [day, setDay] = useState(today)
  const [lines, setLines] = useState<[string, number][]>([])
  const [msg, setMsg] = useState('')
  useEffect(() => {
    if (!day) return
    const from = new Date(`${day}T00:00:00+05:30`)
    const to = new Date(from.getTime() + 86400000)
    const get = (table: string, cols: string) => supabase.from(table).select(cols).gte('created_at', from.toISOString()).lt('created_at', to.toISOString())
    setMsg('Loading…')
    setLines([])
    Promise.all([
      get('food_orders', 'total_amount,tax_amount,discount,payment_method,payment_status,order_status'),
      get('payments', 'amount,payment_status,booking_id'),
      get('refunds', 'refund_amount,refund_status'),
    ]).then(([o, p, r]) => {
      const error = o.error || p.error || r.error
      if (error) return setMsg(error.message)
      const orders = (o.data as any[]).filter(x => x.order_status !== 'cancelled')
      const paid = orders.filter(x => x.payment_status === 'paid')
      const cash = sum(paid.filter(x => x.payment_method === 'cod'), 'total_amount')
      const upi = sum(paid.filter(x => x.payment_method !== 'cod'), 'total_amount')
      const tables = sum((p.data as any[]).filter(x => x.booking_id && x.payment_status === 'paid'), 'amount')
      const refunds = sum((r.data as any[]).filter(x => x.refund_status !== 'failed'), 'refund_amount')
      setLines([['Cash (food)', cash], ['UPI (food)', upi], ['Table booking payments', tables], ['Refunds', -refunds],
        ['Net total', cash + upi + tables - refunds], ['GST in paid food orders', sum(paid, 'tax_amount')],
        ['Discounts given', sum(paid, 'discount')], ['Not yet paid', sum(orders.filter(x => x.payment_status !== 'paid'), 'total_amount')]])
      setMsg('')
    })
  }, [day])
  return (
    <div className="card max-w-md">
      <input type="date" className="field" aria-label="Report date" value={day} onChange={e => setDay(e.target.value)} />
      <p role="status">{msg}</p>
      {lines.map(([name, v]) => <p key={name} className="flex justify-between border-b border-stone-700 py-2"><span>{name}</span><b>₹{v.toFixed(2)}</b></p>)}
    </div>
  )
}
