import { useEffect, useState } from 'react'
import UpiPay from '../components/UpiPay'
import { supabase } from '../services/supabase'

type Food = { id: string; name: string; description: string | null; price: number; image_url: string | null; food_categories: { category_name: string } }

export default function Menu() {
  const [items, setItems] = useState<Food[]>([])
  const [note, setNote] = useState('Loading menu…')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('')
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
    setBusy(true)
    const { data, error } = await supabase.rpc('place_cod_order', { p_items: cart, p_address: address })
    setBusy(false)
    if (error) return setStatus(error.message)
    setPlaced(null)
    setStatus(`Order ${data} placed. Pay cash when it arrives.`)
    setCart({})
  }
  async function send(utr: string) {
    setBusy(true)
    const { data, error } = await supabase.rpc('place_upi_order', { p_items: cart, p_utr: utr })
    setBusy(false)
    if (error) return setStatus(error.code === '23505' ? 'That reference number was already used.' : error.message)
    setStatus('')
    setPlaced({ ref: data as string, paid: false })
    setCart({})
  }
  const shown = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) && (!category || i.food_categories.category_name === category))
  if (sort) shown.sort((a, b) => (sort === 'low' ? a.price - b.price : b.price - a.price))
  const inCart = items.filter(i => cart[i.id])
  const subtotal = inCart.reduce((s, i) => s + i.price * cart[i.id], 0)
  const tax = subtotal * 0.05
  return (
    <div className="-m-4 min-h-screen bg-stone-950 bg-cover bg-fixed bg-center p-4 lg:-mx-8 lg:px-8" style={{ backgroundImage: "linear-gradient(#0c0a09b3,#0c0a09d9), url('/menu-bg.jpg')" }}>
      <h1>Menu</h1>
      <div className="my-4 grid gap-2 sm:grid-cols-3">
        <input className="field" placeholder="Search dishes" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="field" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {[...new Set(items.map(i => i.food_categories.category_name))].map(c => <option key={c}>{c}</option>)}
        </select>
        <select className="field" value={sort} onChange={e => setSort(e.target.value)}>
          <option value="">Sort by name</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option>
        </select>
      </div>
      <p>{note || (!shown.length && 'No dishes match.')}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {shown.map(i => (
          <div key={i.id} className="card !p-3 text-sm">
            <img src={i.image_url || `/dishes/${i.name.toLowerCase().replace(/ /g, '-')}.jpg`} alt={i.name} className="mb-2 h-32 w-full rounded object-cover" onError={e => { e.currentTarget.style.display = 'none' }} />
            <b>{i.name}</b>
            <p className="text-sm text-stone-400">{i.food_categories.category_name}</p>
            <details><summary>Details</summary>{i.description}</details>
            <p className="my-1">₹{i.price}</p>
            <button className="btn w-full" onClick={() => change(i.id, 1)}>Add to cart</button>
          </div>
        ))}
      </div>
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
          <button className={method === 'upi' ? 'btn' : 'card'} onClick={() => setMethod('upi')}>Pay now (QR)</button>
          <button className={method === 'cod' ? 'btn' : 'card'} onClick={() => setMethod('cod')}>Cash on delivery</button>
        </div>
        {method === 'upi' && <UpiPay amount={subtotal + tax} busy={busy} onSubmit={send} />}
        {method === 'cod' && <div className="max-w-md space-y-2">
          <textarea className="field" rows={3} placeholder="Full delivery address" aria-label="Delivery address" value={address} onChange={e => setAddress(e.target.value)} />
          <button className="btn" disabled={busy || address.trim().length < 10} onClick={cash}>Place order, pay ₹{(subtotal + tax).toFixed(2)} in cash</button>
        </div>}
      </div>}
      {placed && (placed.paid
        ? <p role="status" className="card my-3 border-green-500 text-green-400">✅ Payment successful. Order {placed.ref} is confirmed.</p>
        : <p role="status" className="card my-3 text-orange-300">⏳ Order {placed.ref} received. Waiting for payment confirmation…</p>)}
      <p role="status" className="my-3 text-orange-300">{status}</p>
    </div>
  )
}
