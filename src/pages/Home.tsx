import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabase'

type Dish = { id: string; name: string; description: string | null; price: number; image_url: string | null }
type Table = { id: string; table_number: number; seating_capacity: number }
const slots = {
  lunch: ['12:30', '13:00', '13:30', '14:00', '14:30', '15:00'],
  dinner: ['19:30', '20:00', '20:30', '21:00', '21:30', '22:00'],
}
const label = (t: string) => { const [h, m] = t.split(':').map(Number); return `${h > 12 ? h - 12 : h}:${String(m).padStart(2, '0')}` }
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
const chip = (on: boolean) => `cursor-pointer rounded-lg border p-2 ${on ? 'border-orange-500 bg-orange-500 text-stone-950' : 'border-stone-400'}`

export default function Home({ loggedIn }: { loggedIn: boolean }) {
  const go = useNavigate()
  const [dishes, setDishes] = useState<Dish[]>([])
  const [added, setAdded] = useState('')
  const [date, setDate] = useState(today)
  const [session, setSession] = useState<keyof typeof slots>('lunch')
  const [slot, setSlot] = useState('')
  const [free, setFree] = useState<Table[]>()
  const [msg, setMsg] = useState('')
  useEffect(() => {
    supabase.from('food_items').select('*').eq('availability', true).limit(4)
      .then(({ data }) => setDishes(data ?? []))
  }, [])
  function add(d: Dish) {
    if (!loggedIn) return go('/login')
    let cart: Record<string, number> = {}
    try { cart = JSON.parse(localStorage.getItem('cart') || '{}') } catch { /* start empty */ }
    cart[d.id] = (cart[d.id] ?? 0) + 1
    localStorage.setItem('cart', JSON.stringify(cart))
    setAdded(`${d.name} added to your cart.`)
  }
  async function check() {
    if (!slot) return setMsg('Choose a time slot.')
    const { data, error } = await supabase.rpc('available_tables', { p_date: date, p_start: slot })
    setFree(data ?? undefined)
    setMsg(error ? error.message : data.length ? '' : 'No tables free for this time.')
  }
  const reset = () => { setFree(undefined); setMsg('') }
  return (
    <>
      <section className="rounded-2xl bg-stone-950 bg-cover bg-center px-6 py-20" style={{ backgroundImage: "linear-gradient(90deg,#0c0a09 35%,#0c0a0966), url('/hero.jpg')" }}>
        <p className="text-orange-400">Welcome to DineFlow</p>
        <h1 className="font-serif text-4xl sm:text-5xl">Exceptional food.<br /><span className="text-orange-400">Unforgettable experience.</span></h1>
        <p className="my-4 max-w-md">Fine dining, great ambience and delicious cuisine.</p>
        <Link to={loggedIn ? '/menu' : '/login'} className="btn mr-3">Explore menu</Link>
        <a href="#book" className="inline-block rounded-lg border border-orange-400 px-4 py-2">Book a table</a>
      </section>
      <div className="card mt-4 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
        {['🍽️ Delicious dishes', '🪑 20 tables', '🕒 Lunch and dinner', '⭐ ₹200 advance'].map(t => <p key={t}>{t}</p>)}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="!m-0 font-serif">Our popular dishes</h2>
            <Link to={loggedIn ? '/menu' : '/login'} className="rounded-lg border border-orange-400 px-3 py-1">View full menu</Link>
          </div>
          <p role="status" className="text-green-400">{added}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {dishes.map(d => (
              <article key={d.id} className="card flex flex-col !p-0">
                <div className="flex h-28 items-center justify-center overflow-hidden rounded-t-xl bg-stone-700">
                  <img src={d.image_url || `/dishes/${d.name.toLowerCase().replace(/ /g, '-')}.jpg`} alt={d.name} className="h-full w-full object-cover" onError={e => { e.currentTarget.style.display = 'none' }} />
                </div>
                <div className="flex grow flex-col p-3">
                  <b className="font-serif">{d.name}</b>
                  <p className="grow text-sm text-stone-400">{d.description}</p>
                  <p className="my-2 text-lg text-orange-400">₹{d.price}</p>
                  <button className="btn text-sm" onClick={() => add(d)}>{loggedIn ? 'Add to cart' : 'Login to add'}</button>
                </div>
              </article>
            ))}
          </div>
        </section>
        <aside id="book" className="self-start rounded-2xl border-2 border-orange-400 bg-amber-50 p-4 text-stone-900">
          <h2 className="!mt-0 font-serif !text-stone-900">Book a table</h2>
          <label className="block">Select date
            <input type="date" min={today} value={date} onChange={e => { setDate(e.target.value); reset() }} className="mb-3 w-full rounded-lg border border-stone-400 p-2" />
          </label>
          <div className="mb-3 grid grid-cols-2 gap-2">
            {(['lunch', 'dinner'] as const).map(s => <button key={s} className={chip(session === s)} onClick={() => { setSession(s); setSlot(''); reset() }}>{s === 'lunch' ? '☀️ Lunch' : '🌙 Dinner'}</button>)}
          </div>
          <div className="mb-3 grid grid-cols-3 gap-2">
            {slots[session].map(t => <button key={t} className={chip(slot === t)} onClick={() => { setSlot(t); reset() }}>{label(t)}</button>)}
          </div>
          <button className="btn w-full" onClick={() => (loggedIn ? check() : go('/login'))}>{loggedIn ? 'View available tables' : 'Login to view tables'}</button>
          <p role="status" className="mt-2">{msg}</p>
          {!!free?.length && <>
            <ul className="mt-2 grid grid-cols-3 gap-2 text-center text-sm">
              {free.map(t => <li key={t.id} className="rounded-lg bg-green-200 p-2">Table {t.table_number}<br />{t.seating_capacity} seats</li>)}
            </ul>
            <p className="mt-2 text-sm">Reserving with payment is coming soon.</p>
          </>}
        </aside>
      </div>
      <footer className="mt-12 border-t border-stone-700 py-4 text-sm">© DineFlow. Good food, good mood.</footer>
    </>
  )
}
