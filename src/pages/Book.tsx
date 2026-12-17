import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/supabase'

const slots = { Lunch: ['12:30', '13:00', '13:30', '14:00', '14:30', '15:00'], Dinner: ['19:30', '20:00', '20:30', '21:00', '21:30', '22:00'] }
const time = (t: string) => new Date(`2000-01-01T${t}`).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
type Table = { id: string; table_number: number; seating_capacity: number; table_type: string; area: string }

export async function call(name: string, body: object) {
  const { data, error } = await supabase.functions.invoke(name, { body })
  if (!error) return data
  const info = await (error as any).context?.json?.().catch(() => null)
  throw new Error(info?.error ?? error.message)
}
export const loadRazorpay = () => new Promise<void>((ok, fail) => {
  if ((window as any).Razorpay) return ok()
  const s = document.createElement('script')
  s.src = 'https://checkout.razorpay.com/v1/checkout.js'
  s.onload = () => ok()
  s.onerror = () => fail(new Error('Could not load payment window.'))
  document.body.appendChild(s)
})

export default function Book() {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const [date, setDate] = useState(today)
  const [start, setStart] = useState('')
  const [guests, setGuests] = useState(2)
  const [tables, setTables] = useState<Table[]>([])
  const [table, setTable] = useState<Table>()
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [round, setRound] = useState(0)
  const [area, setArea] = useState('Main Hall')
  const [all, setAll] = useState<Table[]>([])
  useEffect(() => {
    supabase.from('restaurant_tables').select('*').eq('is_active', true).order('table_number').then(({ data }) => setAll(data ?? []))
  }, [])
  useEffect(() => {
    setTable(undefined)
    setTables([])
    if (!start) return
    supabase.rpc('available_tables', { p_date: date, p_start: start }).then(({ data, error }) => {
      setTables(data ?? [])
      if (error) setMsg(error.message)
    })
  }, [date, start, round])

  async function pay() {
    setBusy(true)
    setMsg('')
    try {
      await loadRazorpay()
      const order = await call('create-booking', { table_id: table!.id, date, start, guests })
      new (window as any).Razorpay({
        key: order.key, order_id: order.order_id, amount: order.amount, currency: 'INR', name: 'DineFlow', description: 'Table advance', timeout: 540,
        handler: async (response: object) => {
          try { setMsg(`Booking ${(await call('verify-payment', response)).reference} is confirmed.`); setStart('') }
          catch (e) { setMsg((e as Error).message) }
          setBusy(false)
        },
        modal: { ondismiss: () => { setBusy(false); setMsg('Payment not completed. The table is not booked.'); setRound(r => r + 1) } },
      }).open()
    } catch (e) { setMsg((e as Error).message); setBusy(false) }
  }
  const pick = (on: boolean) => `cursor-pointer rounded-lg border p-2 ${on ? 'border-orange-500 bg-orange-500 text-stone-950' : 'border-stone-600'}`
  const look = (t: Table): [string, string] => {
    if (!start) return ['Pick a time', 'border-stone-600 bg-stone-700/60']
    if (!tables.some(x => x.id === t.id)) return ['Reserved', 'border-stone-600 bg-stone-700 text-stone-400']
    if (t.seating_capacity < guests) return ['Too small', 'border-stone-600 bg-stone-700 text-stone-400']
    if (table?.id === t.id) return ['Selected', 'border-orange-300 bg-orange-600']
    return ['Available', 'border-green-500 bg-green-900/70 cursor-pointer']
  }
  return (
    <div className="-m-4 min-h-screen bg-stone-950 bg-cover bg-center p-4 lg:-mx-8" style={{ backgroundImage: "url('/book-bg.jpg')" }}>
      <div className="mx-auto max-w-4xl rounded-2xl bg-stone-900/90 p-4 backdrop-blur">
        <p className="text-stone-400">Customer Dashboard</p>
        <h1>Book a table</h1>
        <p className="mb-4 text-stone-400">Choose your preferred date, guests and table below</p>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="grid grid-cols-2 gap-3">
              <label>Date<input type="date" className="field" min={today} value={date} onChange={e => setDate(e.target.value)} /></label>
              <label>Guests<input type="number" className="field" min={1} value={guests} onChange={e => { setGuests(Math.max(1, Math.floor(+e.target.value))); setTable(undefined) }} /></label>
            </div>
            <div className="mt-4 rounded-xl border border-stone-700 p-3">
              <p className="mb-2 font-semibold">Select your table</p>
              <div className="grid grid-cols-3 gap-4 rounded border-4 border-stone-600 p-3">
                {all.filter(t => t.area === area).map(t => {
                  const [state, style] = look(t)
                  return <button key={t.id} disabled={state !== 'Available' && state !== 'Selected'} onClick={() => setTable(t)} className={`rounded-lg border-y-8 border-x-2 p-1 text-xs ${style}`}><b className="block text-sm">Table {t.table_number}</b>({t.seating_capacity}-seater)<br />{state}</button>
                })}
              </div>
              <p className="mt-2 text-center text-sm">🟩 Available 🟧 Selected ⬜ Reserved</p>
            </div>
          </div>
          <div>
            <p>Area / Dining room</p>
            <div className="mb-3 flex flex-wrap gap-1">
              {['Main Hall', 'Terrace', 'Bar Lounge'].map(a => <button key={a} className={pick(area === a)} onClick={() => { setArea(a); setTable(undefined) }}>{a}</button>)}
            </div>
            {Object.entries(slots).map(([name, list]) => (
              <div key={name} className="mb-3">
                <p>{name}</p>
                <div className="grid grid-cols-3 gap-2">
                  {list.map(t => <button key={t} className={pick(start === t)} onClick={() => { setStart(t); setMsg('') }}>{time(t)}</button>)}
                </div>
              </div>
            ))}
            <p className="my-2 text-sm">Advance ₹200. Refund: ₹200 if cancelled 2 hours or more before, otherwise ₹100.</p>
            <button className="btn w-full" disabled={busy || !table} onClick={pay}>{table ? `Confirm booking for Table ${table.table_number}` : 'Select a time and table'}</button>
            <p role="status" className="my-2 text-orange-300">{msg}</p>
            <Link className="underline" to="/bookings">My bookings</Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export function Bookings() {
  const [rows, setRows] = useState<any[]>()
  const [msg, setMsg] = useState('')
  const [round, setRound] = useState(0)
  async function cancel(id: string) {
    if (!confirm('Cancel this booking? Refund: ₹200 if 2 hours or more before, otherwise ₹100.')) return
    setMsg('Cancelling…')
    try { setMsg((await call('cancel-booking', { booking_id: id })).message) } catch (e) { setMsg((e as Error).message) }
    setRound(r => r + 1)
  }
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const res = await supabase.from('table_bookings').select('*, restaurant_tables(table_number), refunds(refund_amount,refund_status)').eq('customer_id', data.user!.id).neq('payment_status', 'pending').order('booking_date', { ascending: false })
      setRows(res.data ?? [])
    })
  }, [round])
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <h1>My bookings</h1>
      <p role="status">{msg}</p>
      {!rows ? <p>Loading…</p> : !rows.length && <p>No bookings yet. <Link className="underline" to="/book">Book a table</Link></p>}
      {rows?.map(b => <div key={b.id} className="card"><b>{b.booking_reference}</b><p>{b.booking_date}, {time(b.start_time)}, Table {b.restaurant_tables.table_number}, {b.guest_count} guests</p><p>{b.booking_status}, paid ₹{b.amount_paid}</p>{[b.refunds].flat().filter(Boolean).map((r: any) => <p key="r">Refund ₹{r.refund_amount}: {r.refund_status}</p>)}{b.booking_status === 'confirmed' && <button className="underline" onClick={() => cancel(b.id)}>Cancel booking</button>}</div>)}
    </div>
  )
}
