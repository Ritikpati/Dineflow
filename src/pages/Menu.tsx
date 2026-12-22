import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Coupon from '../components/Coupon'
import UpiPay from '../components/UpiPay'
import { supabase } from '../services/supabase'
import { useOrderHours } from '../services/orderHours'


type Food = { id: string; name: string; description: string | null; price: number; image_url: string | null; food_categories: { category_name: string } }
type TableRow = { id: string; table_number: number }
const icons: Record<string, string> = { 'North Indian': '🍛', 'South Indian': '🥞', Chinese: '🍜', Biryani: '🍲', Desserts: '🍰', Beverages: '☕' }

export default function Menu() {
  const hours = useOrderHours()
  // Food = delivery through the cart, Dineout = eat at a table. A scanned table QR starts on Dineout.
  const [mode, setMode] = useState<'food' | 'dineout'>(() => localStorage.getItem('dineflow_table') ? 'dineout' : 'food')
  const [items, setItems] = useState<Food[]>([])
  const [note, setNote] = useState('Loading menu…')
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get('q') ?? '')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('')
  const [favs, setFavs] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('favs') || '[]') } catch { return [] } })
  useEffect(() => localStorage.setItem('favs', JSON.stringify(favs)), [favs])
  const [cart, setCart] = useState<Record<string, number>>(() => { try { return JSON.parse(localStorage.getItem('cart') || '{}') } catch { return {} } })
  useEffect(() => {
    supabase.from('food_items').select('*, food_categories(category_name)').eq('availability', true).order('name')
      .then(({ data, error }) => { setItems((data as Food[]) ?? []); setNote(error ? error.message : data?.length ? '' : 'No dishes yet.') })
  }, [])
  useEffect(() => localStorage.setItem('cart', JSON.stringify(cart)), [cart])
  const change = (id: string, by: number) => setCart(c => {
    const next = { ...c, [id]: (c[id] ?? 0) + by }
    if (next[id] <= 0) delete next[id]
    return next
  })
  const [status, setStatus] = useState('')
  const [off, setOff] = useState(0)
  const [placed, setPlaced] = useState<{ ref: string; paid: boolean } | null>(null)
  useEffect(() => {
    if (!placed || placed.paid) return
    const ref = placed.ref
    const check = () => supabase.from('food_orders').select('payment_status').eq('order_reference', ref).maybeSingle()
      .then(({ data }) => { if (data?.payment_status === 'paid') setPlaced({ ref, paid: true }) })
    const ch = supabase.channel(`order-${ref}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'food_orders', filter: `order_reference=eq.${ref}` },
        p => { if (p.new.payment_status === 'paid') setPlaced({ ref, paid: true }) })
      .subscribe()
    const timer = setInterval(check, 10000) // fallback if realtime is not enabled
    return () => { clearInterval(timer); supabase.removeChannel(ch) }
  }, [placed])
  const [busy, setBusy] = useState(false)
  const [method, setMethod] = useState<'' | 'upi' | 'cod'>('')
  const [address, setAddress] = useState('')
  async function cash() {
    if (!hours.open) return setStatus(hours.message)
    setBusy(true)
    const { data, error } = await supabase.rpc('place_cod_order', { p_items: cart, p_address: address })
    setBusy(false)
    if (error) return setStatus(error.message)
    setPlaced(null)
    setStatus(`Order ${data} placed. Pay cash when it arrives.`)
    setCart({})
  }
  async function send(utr: string) {
    if (!hours.open) return setStatus(hours.message)
    setBusy(true)
    const { data, error } = await supabase.rpc('place_upi_order', { p_items: cart, p_utr: utr })
    setBusy(false)
    if (error) return setStatus(error.code === '23505' ? 'That reference number was already used.' : error.message)
    setStatus('')
    setPlaced({ ref: data as string, paid: true })
    setCart({})
  }

  // ---- Order now (dine-in, sent to the kitchen with a table) ----
  const [tables, setTables] = useState<TableRow[]>([])
  const [orderNowItem, setOrderNowItem] = useState<Food | null>(null)
  const [tableId, setTableId] = useState('')
  const [qty, setQty] = useState(1)
  const [nowMethod, setNowMethod] = useState<'' | 'upi'>('')
  const [nowMsg, setNowMsg] = useState<{ ok: boolean; text: string } | null>(null)
  useEffect(() => {
    supabase.from('restaurant_tables').select('id,table_number').eq('is_active', true).order('table_number')
      .then(({ data }) => setTables((data as TableRow[]) ?? []))
  }, [])
  const [savedTable, setSavedTable] = useState(() => localStorage.getItem('dineflow_table') || '')
  const scanned = tables.find(t => t.id === savedTable)
  const openOrderNow = (item: Food) => { setOrderNowItem(item); setTableId(scanned?.id ?? ''); setQty(1); setNowMethod(''); setNowMsg(null) }
  async function placeNow(kind: 'cod' | 'upi', utr?: string) {
    if (!orderNowItem) return
    if (!hours.open) return setNowMsg({ ok: false, text: hours.message })
    const table = tables.find(t => t.id === tableId)
    if (!table) return setNowMsg({ ok: false, text: 'Please select your table.' })
    const p_items = { [orderNowItem.id]: qty }
    setNowMsg(null)
    setBusy(true)
    const { data, error } = await supabase.rpc('place_table_order', { p_items, p_table: tableId, p_utr: kind === 'upi' ? utr : null })
    setBusy(false)
    if (error) return setNowMsg({ ok: false, text: error.code === '23505' ? 'That reference number was already used.' : error.message })
    if (kind === 'upi') setPlaced({ ref: data as string, paid: true })
    setNowMsg({ ok: true, text: `✅ Order ${data} placed successfully for table ${table.table_number}. ${kind === 'cod' ? 'The kitchen has it. Pay cash at the table.' : 'Payment is waiting to be checked.'}` })
  }

  const shown = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) && (!category || i.food_categories.category_name === category))
  if (sort) shown.sort((a, b) => (sort === 'low' ? a.price - b.price : b.price - a.price))
  const inCart = items.filter(i => cart[i.id])
  const gross = inCart.reduce((s, i) => s + i.price * cart[i.id], 0)
  const subtotal = gross - Math.round(gross * off) / 100
  const tax = subtotal * 0.05
  const nowTotal = orderNowItem ? orderNowItem.price * qty * (1 - off / 100) * 1.05 : 0
  return (
    <div className="-m-4 min-h-screen bg-stone-950 bg-cover bg-fixed bg-center p-4 lg:-mx-8 lg:px-8" style={{ backgroundImage: "linear-gradient(#0c0a09b3,#0c0a09d9), url('/menu-bg.jpg')" }}>
      <Link to="/customer/dashboard" className="mb-3 inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-amber-100 hover:border-orange-400/70 hover:bg-orange-500/10">← Back to Dashboard</Link>
      <div className="rounded-3xl border border-orange-500/30 bg-cover bg-center p-5 sm:p-8" style={{ backgroundImage: "linear-gradient(90deg, rgba(12,10,9,.9), rgba(124,45,18,.55) 55%, rgba(12,10,9,.2)), url('/dine.jpg')" }}>
        <h1>Menu</h1>
        <div className="my-3 grid max-w-md grid-cols-2 gap-2" role="group" aria-label="How do you want to eat?">
          {([['food', '🍔', 'Food', 'Delivered to you'], ['dineout', '🍽️', 'Dineout', 'Eat at the restaurant']] as const).map(([key, icon, title, hint]) => (
            <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}
              className={`rounded-2xl border p-3 text-center ${mode === key ? 'border-orange-300 bg-orange-600/90 text-white' : 'border-white/20 bg-black/70 text-stone-200'}`}>
              <span className="block text-3xl" aria-hidden="true">{icon}</span>
              <b className="block">{title}</b>
              <span className="text-xs">{hint}</span>
            </button>
          ))}
        </div>
      </div>
      {mode === 'dineout' && <p className="my-3"><Link to="/book" className="underline">Book a table for later</Link></p>}
      {mode === 'dineout' && scanned && <p role="status" className="card my-3 flex flex-wrap items-center gap-3 border-green-500 text-green-300">📍 Ordering for <b>Table {scanned.table_number}</b><button type="button" className="underline" onClick={() => { localStorage.removeItem('dineflow_table'); setSavedTable('') }}>Not your table?</button></p>}
      <Coupon off={off} setOff={setOff} refresh={`${placed?.ref} ${orderNowItem?.id}`} />
      {!hours.open && <p role="status" className="card my-3 border-amber-500 text-amber-300">🕒 {hours.message} You can still browse the menu.</p>}
      <div className="my-4 flex flex-wrap gap-2">
        <input className="field min-w-0 flex-1" placeholder="Search dishes" aria-label="Search dishes" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="field !w-auto" aria-label="Sort dishes" value={sort} onChange={e => setSort(e.target.value)}>
          <option value="">Sort by: Name</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option>
        </select>
      </div>
      <div className="mb-4 flex gap-3 overflow-x-auto pb-1">
        {['', ...new Set(items.map(i => i.food_categories.category_name))].map(c => (
          <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${category === c ? 'border-orange-400 bg-orange-500 text-white' : 'border-white/10 bg-stone-900 text-stone-200'}`}>
            <span aria-hidden="true">{c ? icons[c] ?? '🍽️' : '▦'}</span> {c || 'All'}
          </button>
        ))}
      </div>
      <p>{note || (!shown.length && 'No dishes match.')}</p>
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {shown.map(i => (
          <div key={i.id} className="card group flex flex-col !border-orange-500/30 !bg-stone-900/95 !p-2 text-sm">
            <div className="relative mb-2 h-36 overflow-hidden rounded-lg bg-stone-700/60">
              <span className="absolute inset-0 flex items-center justify-center text-4xl opacity-40" aria-hidden="true">🍽️</span>
              <img src={i.image_url || `/dishes/${i.name.toLowerCase().replace(/ /g, '-')}.jpg`} alt={i.name} className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-110" onError={e => { e.currentTarget.style.display = 'none' }} />
              <button type="button" aria-label={`Favourite ${i.name}`} aria-pressed={favs.includes(i.id)}
                onClick={() => setFavs(f => f.includes(i.id) ? f.filter(x => x !== i.id) : [...f, i.id])}
                className={`absolute right-2 top-2 h-9 w-9 rounded-full bg-black/70 text-xl ${favs.includes(i.id) ? 'text-red-500' : 'text-white'}`}>
                {favs.includes(i.id) ? '♥' : '♡'}
              </button>
            </div>
            <b className="text-base text-white">{i.name}</b>
            <span className="my-1 w-fit rounded-md bg-orange-500/15 px-2 py-0.5 text-xs text-orange-200">{i.food_categories.category_name}</span>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
              <b className="text-lg text-white">₹{i.price}</b>
              {mode === 'food' ? (
                <button onClick={() => change(i.id, 1)} disabled={!hours.open} className={cart[i.id] ? 'btn !bg-green-600 !px-3' : 'btn !px-3'}>
                  {cart[i.id] ? `✓ Added (${cart[i.id]})` : 'Add to Cart'}
                </button>
              ) : (
                <button onClick={() => openOrderNow(i)} disabled={!hours.open} className="btn !px-3">Order at table</button>
              )}
            </div>
          </div>
        ))}
      </div>
      {mode === 'food' && <>
      <h2>Your cart</h2>
      {!inCart.length ? <p>Your cart is empty.</p> : <div className="card">
        {inCart.map(i => (
          <p key={i.id} className="mb-2 flex gap-3">
            <span className="mr-auto">{i.name}</span>
            <button aria-label="Decrease" onClick={() => change(i.id, -1)}>−</button>{cart[i.id]}
            <button aria-label="Increase" onClick={() => change(i.id, 1)}>+</button>
            <button className="underline" onClick={() => change(i.id, -cart[i.id])}>Remove</button>
          </p>
        ))}
        <p>Subtotal ₹{subtotal.toFixed(2)}, estimated tax (5%) ₹{tax.toFixed(2)}</p>
        <p className="font-bold">Total ₹{(subtotal + tax).toFixed(2)}</p>
        <div className="my-3 grid max-w-md grid-cols-2 gap-2">
          <button disabled={!hours.open} className={method === 'upi' ? 'btn' : 'card'} onClick={() => setMethod('upi')}>Pay now (QR)</button>
          <button disabled={!hours.open} className={method === 'cod' ? 'btn' : 'card'} onClick={() => setMethod('cod')}>Cash on delivery</button>
        </div>
        {hours.open && method === 'upi' && <UpiPay amount={subtotal + tax} busy={busy} onSubmit={send} />}
        {hours.open && method === 'cod' && <div className="max-w-md space-y-2">
          <textarea className="field" rows={3} placeholder="Full delivery address" aria-label="Delivery address" value={address} onChange={e => setAddress(e.target.value)} />
          <button className="btn" disabled={busy || address.trim().length < 10} onClick={cash}>Place order, pay ₹{(subtotal + tax).toFixed(2)} in cash</button>
        </div>}
      </div>}
      </>}
      {placed && (placed.paid
        ? <p role="status" className="card my-3 border-green-500 text-green-400">✅ Payment successful. Order {placed.ref} is confirmed.</p>
        : <p role="status" className="card my-3 text-orange-300">⏳ Order {placed.ref} received. Waiting for payment confirmation…</p>)}
      <p role="status" className="my-3 text-orange-300">{status}</p>

      {orderNowItem && (
        <div className="fixed inset-0 z-50 flex overflow-y-auto bg-black/70 p-4">
          <div className="card m-auto w-full max-w-sm space-y-3">
            {nowMsg?.ok ? <>
              <p role="status" className="text-green-400">{nowMsg.text}</p>
              <button type="button" className="btn w-full" onClick={() => setOrderNowItem(null)}>Done</button>
            </> : <>
              <h2>Order {orderNowItem.name}</h2>
              <div className="flex items-center gap-3">
                <span className="mr-auto">₹{orderNowItem.price} each</span>
                <button type="button" aria-label="Decrease" onClick={() => setQty(q => Math.max(1, q - 1))}>−</button>{qty}
                <button type="button" aria-label="Increase" onClick={() => setQty(q => q + 1)}>+</button>
              </div>
              <select className="field" aria-label="Your table" value={tableId} onChange={e => setTableId(e.target.value)}>
                <option value="">Select your table</option>
                {tables.map(t => <option key={t.id} value={t.id}>Table {t.table_number}</option>)}
              </select>
              <p className="font-bold">Total ₹{nowTotal.toFixed(2)} (incl. 5% tax)</p>
              {nowMsg && <p role="alert" className="text-red-400">{nowMsg.text}</p>}
              {tableId && hours.open && <>
                <button type="button" className="btn w-full" disabled={busy} onClick={() => placeNow('cod')}>
                  {busy ? 'Placing order…' : 'Order now · pay cash at table'}
                </button>
                <button type="button" className={nowMethod === 'upi' ? 'btn w-full' : 'card w-full'} onClick={() => setNowMethod(nowMethod === 'upi' ? '' : 'upi')}>
                  Order now · pay online (QR)
                </button>
                {nowMethod === 'upi' && <UpiPay amount={nowTotal} busy={busy} onSubmit={utr => placeNow('upi', utr)} />}
              </>}
              <button type="button" className="underline" onClick={() => setOrderNowItem(null)}>Cancel</button>
            </>}
          </div>
        </div>
      )}
    </div>
  )
}