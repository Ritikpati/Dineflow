import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import UpiPay from '../components/UpiPay'
import { supabase } from '../services/supabase'

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
// One start time every 30 minutes, counted from the opening time. The last start leaves a full hour before closing.
const halfHourly = (from: string, to: string) => { const out: string[] = []; for (let m = mins(from); m + 60 <= mins(to); m += 30) out.push(hhmm(m)); return out }
const DEFAULT_HOURS = { lunch: ['12:30', '15:30'], dinner: ['19:30', '22:30'] }
const time = (t: string) => new Date(`2000-01-01T${t}`).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
type Table = { id: string; table_number: number; seating_capacity: number; table_type: string; area: string }

export default function Book() {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const [date, setDate] = useState(today)
  const [start, setStart] = useState('')
  const [guests, setGuests] = useState(2)
  const [tables, setTables] = useState<Table[]>([])
  const [picked, setPicked] = useState<Table[]>([])
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [round, setRound] = useState(0)
  const [area, setArea] = useState('Main Hall')
  const [hours, setHours] = useState(DEFAULT_HOURS)
  const [all, setAll] = useState<Table[]>([])
  const [placed, setPlaced] = useState<{ ref: string; paid: boolean } | null>(null)
  useEffect(() => {
    if (!placed || placed.paid) return
    const ref = placed.ref
    const check = () => supabase.from('table_bookings').select('payment_status').eq('booking_reference', ref).maybeSingle()
      .then(({ data }) => { if (data?.payment_status === 'paid') setPlaced({ ref, paid: true }) })
    const ch = supabase.channel(`booking-${ref}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'table_bookings', filter: `booking_reference=eq.${ref}` },
        p => { if (p.new.payment_status === 'paid') setPlaced({ ref, paid: true }) })
      .subscribe()
    const timer = setInterval(check, 10000)
    return () => { clearInterval(timer); supabase.removeChannel(ch) }
  }, [placed])
  useEffect(() => {
    supabase.from('restaurant_settings').select('booking_lunch_start,booking_lunch_end,booking_dinner_start,booking_dinner_end').limit(1).maybeSingle().then(({ data }) => {
      if (data) setHours({ lunch: [data.booking_lunch_start.slice(0, 5), data.booking_lunch_end.slice(0, 5)], dinner: [data.booking_dinner_start.slice(0, 5), data.booking_dinner_end.slice(0, 5)] })
    })
  }, [])
  useEffect(() => {
    supabase.from('restaurant_tables').select('*').eq('is_active', true).order('table_number').then(({ data }) => setAll(data ?? []))
  }, [])
  useEffect(() => {
    setPicked([])
    setTables([])
    if (!start) return
    supabase.rpc('available_tables', { p_date: date, p_start: start }).then(({ data, error }) => {
      setTables(data ?? [])
      if (error) setMsg(error.message)
    })
  }, [date, start, round])

  async function send(utr: string) {
    setBusy(true)
    const { data, error } = await supabase.rpc('place_upi_booking_multi', { p_tables: picked.map(t => t.id), p_date: date, p_start: start, p_guests: guests, p_utr: utr })
    setBusy(false)
    if (error) return setMsg(error.code === '23505' ? 'That reference number was already used.' : error.code === '23P01' ? 'That table was just taken.' : error.message)
    setMsg('')
    setPlaced({ ref: (data as string[]).join(', '), paid: true })
    setStart('')
    setRound(r => r + 1)
  }
  const seats = picked.reduce((n, t) => n + t.seating_capacity, 0)
  const pick = (on: boolean) => `cursor-pointer rounded-lg border p-2 ${on ? 'border-orange-500 bg-orange-500 text-stone-950' : 'border-stone-600'}`
  const look = (t: Table): [string, string] => {
    if (!start) return ['Pick a time', 'border-stone-600 bg-stone-700/60']
    if (!tables.some(x => x.id === t.id)) return ['Reserved', 'border-stone-600 bg-stone-700 text-stone-400']
    if (picked.some(p => p.id === t.id)) return ['Selected', 'border-orange-300 bg-orange-600']
    return ['Available', 'border-green-500 bg-green-900/70 cursor-pointer']
  }
  return (
    <div className="-m-4 min-h-screen bg-stone-950 bg-cover bg-center p-4 lg:-mx-8" style={{ backgroundImage: "url('/book-bg.jpg')" }}>
      <div className="mx-auto max-w-4xl rounded-2xl bg-stone-900/90 p-4 backdrop-blur">
        <Link to="/customer/dashboard" className="mb-3 inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-amber-100 hover:border-orange-400/70 hover:bg-orange-500/10">← Back to Dashboard</Link>
        <h1>Book a table</h1>
        <p className="mb-4 text-stone-400">Choose your preferred date, guests and table below</p>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="grid grid-cols-2 gap-3">
              <label>Date<input type="date" className="field" min={today} value={date} onChange={e => setDate(e.target.value)} /></label>
              <label>Guests<input type="number" className="field" min={1} value={guests} onChange={e => { setGuests(Math.max(1, Math.floor(+e.target.value))) }} /></label>
            </div>
            <div className="mt-4 rounded-xl border border-stone-700 p-3">
              <p className="mb-2 font-semibold">Select your table(s)</p>
              <p className="mb-2 text-xs text-stone-400">Tap more than one table if you need extra seats (up to 5). Times are every 30 minutes. A booking holds a table for 1 hour (tables seating 8 or more: 1 hr 30 min).</p>
              <div className="grid grid-cols-3 gap-4 rounded border-4 border-stone-600 p-3">
                {all.filter(t => t.area === area).map(t => {
                  const [state, style] = look(t)
                  return <button key={t.id} disabled={state !== 'Available' && state !== 'Selected'} onClick={() => setPicked(ps => ps.some(p => p.id === t.id) ? ps.filter(p => p.id !== t.id) : ps.length < 5 ? [...ps, t] : ps)} className={`rounded-lg border-y-8 border-x-2 p-1 text-xs ${style}`}><b className="block text-sm">Table {t.table_number}</b>({t.seating_capacity}-seater{t.seating_capacity >= 8 ? ', 1h30' : ', 1h'})<br />{state}</button>
                })}
              </div>
              <p className="mt-2 text-center text-sm">🟩 Available 🟧 Selected ⬜ Reserved</p>
            </div>
          </div>
          <div>
            <p>Area / Dining room</p>
            <div className="mb-3 flex flex-wrap gap-1">
              {['Main Hall', 'Terrace', 'Bar Lounge'].map(a => <button key={a} className={pick(area === a)} onClick={() => setArea(a)}>{a}</button>)}
            </div>
            {Object.entries({ Lunch: halfHourly(...(hours.lunch as [string, string])), Dinner: halfHourly(...(hours.dinner as [string, string])) }).map(([name, list]) => (
              <div key={name} className="mb-3">
                <p>{name}</p>
                <div className="grid grid-cols-3 gap-2">
                  {list.map(t => <button key={t} className={pick(start === t)} onClick={() => { setStart(t); setMsg('') }}>{time(t)}</button>)}
                </div>
              </div>
            ))}
            <p className="my-2 text-sm">Advance ₹200 per table. Refund per table: ₹200 if cancelled 2 hours or more before, otherwise ₹100.</p>
            {!picked.length ? <p className="card text-center">Select a time and one or more tables</p>
              : seats < guests ? <p className="card text-center text-orange-300">Tables {picked.map(t => t.table_number).join(', ')} seat {seats}; you need seats for {guests} guests. Select another table.</p>
              : picked.length > guests ? <p className="card text-center text-orange-300">You have selected more tables than guests. Remove a table.</p>
              : <>
                <p className="text-center text-sm">Tables {picked.map(t => t.table_number).join(', ')} · {seats} seats · ₹200 × {picked.length}</p>
                <UpiPay key={picked.length} amount={200 * picked.length} busy={busy} onSubmit={send} />
              </>}
            {placed && (placed.paid
              ? <p role="status" className="my-2 text-green-400">✅ Table booked! Booking {placed.ref} is confirmed.</p>
              : <p role="status" className="my-2 text-orange-300">⏳ Booking {placed.ref} received. Waiting for payment confirmation…</p>)}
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
    const { data, error } = await supabase.rpc('cancel_my_booking', { p_booking: id })
    setMsg(error ? error.message : `Cancelled. The restaurant will send your ₹${data} refund by UPI.`)
    setRound(r => r + 1)
  }
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const res = await supabase.from('table_bookings').select('*, restaurant_tables(table_number), refunds(refund_amount,refund_status)').eq('customer_id', data.user!.id).neq('booking_status', 'expired').order('booking_date', { ascending: false })
      setRows(res.data ?? [])
    })
  }, [round])
  useEffect(() => {
    const ch = supabase.channel('my-bookings')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'table_bookings' }, () => setRound(r => r + 1))
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [])
  return (
  <div
    className="-m-4 min-h-screen bg-stone-950 bg-cover bg-center bg-fixed p-4 lg:-mx-8"
    style={{ backgroundImage: "url('/bookings-bg.jpg')" }}
  >
    <div className="mx-auto max-w-3xl space-y-3 rounded-2xl bg-stone-900/90 p-4 backdrop-blur">
      <h1>My bookings</h1>
      <p role="status">{msg}</p>
      {!rows ? <p>Loading…</p> : !rows.length && <p>No bookings yet. <Link className="underline" to="/book">Book a table</Link></p>}
      {rows?.map(b => (
        <div key={b.id} className="card">
          <b>{b.booking_reference}</b>
          <p>{b.booking_date}, {time(b.start_time)}, Table {b.restaurant_tables.table_number}, {b.guest_count} guests</p>
          <p>{b.booking_status === 'pending' ? 'waiting for payment check' : b.booking_status}, paid ₹{b.amount_paid}</p>
          {[b.refunds].flat().filter(Boolean).map((r: any, i: number) => <p key={i}>Refund ₹{r.refund_amount}: {r.refund_status}</p>)}
          {b.booking_status === 'confirmed' && <button className="underline" onClick={() => cancel(b.id)}>Cancel booking</button>}
        </div>
      ))}
    </div>
  </div>
)
}