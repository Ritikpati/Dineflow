import { useEffect, useState, type ReactNode } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { supabase } from '../services/supabase'
import { Avatar, Icon, LiveDot, Skeletons, rise } from './ui'
import { useOrderHours } from '../services/orderHours'
import {
  ORDER_STEPS, canCancel, fmtDate, fmtTime, greeting, isActiveOrder, isUpcoming, money, orderKind, startsAt,
  useBookings, useOrders, type CustomerCtx,
} from './shared'

type Dish = { id: string; name: string; price: number; image_url: string | null }

// Display-only promo cards (there is no discount logic in the database). Edit the text/links here.
const OFFERS = [
  { title: 'Get 20% OFF', text: 'on your next order', cta: 'Order Now', to: '/menu', img: '/dishes/chicken-biryani.jpg', tag: '20%\nOFF' },
  { title: 'Free Dessert', text: 'on table booking', cta: 'Book Now', to: '/book', img: '/dishes/gulab-jamun.jpg', tag: '' },
] as const

const QUICK = [
  { to: '/customer/orders', label: 'My Orders', icon: 'orders' },
  { to: '/customer/bookings', label: 'My Bookings', icon: 'calendar' },
  { to: '/customer/profile', label: 'Profile', icon: 'user' },
  { to: '/menu', label: 'Menu', icon: 'fork' },
] as const

// The customer sees four stages; the kitchen's five statuses map onto them.
const STAGES = ['Ordered', 'Preparing', 'Ready', 'Delivered']
const stageOf = (s: string) => (s === 'preparing' ? 1 : s === 'ready' ? 2 : s === 'served' ? 3 : 0)

// Same rule as the Menu and Home pages: the uploaded image, else /public/dishes/<dish-name>.jpg.
const dishImg = (d: { name: string; image_url: string | null }) => d.image_url || `/dishes/${d.name.toLowerCase().replace(/ /g, '-')}.jpg`

function Img({ src, className }: { src: string | null | undefined; className: string }) {
  const [bad, setBad] = useState(false)
  if (!src || bad) return <div className={`${className} flex items-center justify-center bg-stone-800 text-orange-300/60`}><Icon name="fork" className="h-8 w-8" /></div>
  return <img src={src} alt="" className={`${className} object-cover`} onError={() => setBad(true)} />
}

function Card({ title, icon, link, children, delay }: { title: string; icon: 'orders' | 'calendar' | 'star' | 'gift' | 'bolt'; link?: { to: string; label: string }; children: ReactNode; delay: number }) {
  return (
    <section className="cd-rise rounded-3xl border border-orange-500/20 bg-stone-900/70 p-5" style={rise(delay)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-lg font-semibold text-amber-50"><Icon name={icon} className="h-5 w-5 text-orange-400" />{title}</h2>
        {link && <Link to={link.to} className="inline-flex items-center gap-1 text-sm font-medium text-orange-300 hover:text-orange-200">{link.label} <Icon name="arrow" className="h-4 w-4" /></Link>}
      </div>
      {children}
    </section>
  )
}

export default function CustomerDashboard() {
  const { userId, profile } = useOutletContext<CustomerCtx>()
  const orders = useOrders(userId)
  const bookings = useBookings(userId)
  const hours = useOrderHours()
  const first = profile.full_name.trim().split(' ')[0] || 'Guest'
  const initials = first[0]?.toUpperCase() ?? '?'

  const [dishes, setDishes] = useState<Dish[]>()
  const [added, setAdded] = useState('')
  useEffect(() => {
    supabase.from('food_items').select('id,name,price,image_url').eq('availability', true).order('name').limit(100)
      .then(({ data }) => setDishes((data as Dish[]) ?? []))
  }, [])
  // A different handful each visit.
  const [picks, setPicks] = useState<Dish[]>([])
  useEffect(() => { if (dishes) setPicks([...dishes].sort(() => Math.random() - 0.5).slice(0, 4)) }, [dishes])

  // Same localStorage cart the Menu page uses, so the dish is waiting in the cart on /menu.
  const addToCart = (id: string) => {
    try {
      const cart = JSON.parse(localStorage.getItem('cart') || '{}')
      cart[id] = (cart[id] ?? 0) + 1
      localStorage.setItem('cart', JSON.stringify(cart))
      setAdded(id)
      setTimeout(() => setAdded(a => (a === id ? '' : a)), 2000)
    } catch { /* storage unavailable */ }
  }

  const active = orders.rows?.filter(isActiveOrder) ?? []
  const liveOrder = active[0]
  const upcoming = (bookings.rows?.filter(isUpcoming) ?? []).sort((a, b) => startsAt(a) - startsAt(b))
  const next = upcoming[0]
  const loading = !orders.rows || !bookings.rows

  const liveItems = liveOrder?.food_order_items ?? []
  const liveFirst = liveItems[0]
  const liveDish = dishes?.find(d => d.name === liveFirst?.food_name)
  const liveImg = liveDish ? dishImg(liveDish) : null
  const stage = liveOrder ? stageOf(liveOrder.order_status) : 0
  const statusLabel = liveOrder ? ORDER_STEPS.find(s => s.key === liveOrder.order_status)?.label ?? liveOrder.order_status : ''

  const actions = [
    { to: '/menu', icon: 'fork', title: 'Order Food', text: 'Explore our menu & order now', primary: true },
    { to: '/book', icon: 'calendar', title: 'Book a Table', text: 'Reserve your favourite spot', primary: false },
  ] as const

  return (
    <div>
      {/* Welcome + the two primary actions */}
      <section className="cd-rise relative overflow-hidden rounded-3xl border border-white/10 bg-stone-900 bg-cover bg-right"
        style={{ backgroundImage: "linear-gradient(90deg, #0c0a09 18%, #0c0a09cc 45%, #0c0a0933 80%), url('/hero.jpg')" }}>
        <div className="p-6 sm:p-9">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-[.25em] text-orange-300">{greeting()}</p>
              <h1 className="cd-h1 mt-2 !text-[clamp(1.9rem,4vw,2.8rem)]">Welcome back, <span className="text-orange-300">{first}!</span> <span aria-hidden="true">👋</span></h1>
              <p className="mt-3 max-w-md text-lg text-stone-200">Indulge in delicious food and memorable moments</p>
              <span className="mt-4 block h-0.5 w-16 bg-orange-500" />
            </div>
            <Link to="/customer/profile" aria-label="Open your profile" className="shrink-0 lg:hidden"><Avatar initials={initials} className="h-16 w-16 text-xl ring-2 ring-orange-400/70" /></Link>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:max-w-[60%]" aria-label="Quick actions">
            {actions.map((a, i) => (
              <Link key={a.to} to={a.to} style={rise(i + 1)}
                className={`cd-rise cd-lift group flex items-center gap-4 rounded-2xl border p-4 ${a.primary ? 'border-orange-400/60 bg-gradient-to-r from-orange-600 to-orange-500 text-white' : 'border-white/15 bg-stone-900/80 text-amber-50 backdrop-blur'}`}>
                <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl ${a.primary ? 'bg-white/20' : 'bg-white/10'}`}><Icon name={a.icon} className="h-7 w-7" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xl font-bold">{a.title}</span>
                  <span className="block text-sm opacity-90">{a.text}</span>
                  {a.primary && <span className={`mt-1 block text-xs font-semibold ${hours.open ? 'text-emerald-100' : 'text-amber-100'}`}>{hours.short}</span>}
                </span>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/40 transition group-hover:translate-x-1"><Icon name="arrow" className="h-5 w-5" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_21rem]">
        {/* My Active Order */}
        <Card title="My Active Order" icon="orders" link={{ to: '/customer/orders', label: 'View All' }} delay={3}>
          {loading ? <Skeletons count={1} height="h-40" /> : liveOrder && liveFirst ? (
            <>
              <div className="flex gap-4">
                <Img src={liveImg} className="h-28 w-32 shrink-0 rounded-2xl" />
                <div className="min-w-0">
                  <p className="truncate text-lg font-semibold">{liveFirst.food_name}{liveItems.length > 1 && <span className="text-sm font-normal text-stone-400"> +{liveItems.length - 1} more</span>}</p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-medium text-orange-300"><Icon name="clock" className="h-4 w-4" />{statusLabel}</p>
                  <p className="mt-1 text-xs text-stone-400">{liveOrder.order_reference} · {orderKind(liveOrder)}</p>
                  <p className="mt-1 text-sm text-stone-300">{money(liveOrder.total_amount)}</p>
                </div>
              </div>
              <ol className="relative mt-5 grid grid-cols-4" aria-label={`Order progress: ${STAGES[stage]}`}>
                <div className="absolute left-[12.5%] right-[12.5%] top-[11px] h-0.5 bg-white/10"><div className="cd-fill h-full bg-orange-500" style={{ width: `${(stage / 3) * 100}%` }} /></div>
                {STAGES.map((s, i) => (
                  <li key={s} className="relative flex flex-col items-center text-center">
                    <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-[11px] font-bold ${i < stage ? 'border-orange-500 bg-orange-500 text-stone-950' : i === stage ? 'cd-now border-orange-400 bg-stone-900 text-orange-300' : 'border-white/20 bg-stone-900 text-stone-500'}`}>{i < stage ? '✓' : '•'}</span>
                    <span className={`mt-2 text-xs ${i === stage ? 'font-semibold text-orange-300' : i < stage ? 'text-stone-300' : 'text-stone-500'}`}>{s}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex justify-end"><LiveDot /></div>
            </>
          ) : (
            <div className="py-8 text-center text-stone-400"><p>No orders in progress.</p><Link to="/menu" className="cd-btn mt-4">Order food</Link></div>
          )}
        </Card>

        {/* Upcoming Booking */}
        <Card title="Upcoming Booking" icon="calendar" link={{ to: '/customer/bookings', label: 'View All' }} delay={4}>
          {loading ? <Skeletons count={1} height="h-40" /> : next ? (
            <>
              <div className="flex gap-4">
                <img src="/book-table.jpg" alt="" className="h-28 w-32 shrink-0 rounded-2xl object-cover" onError={e => { e.currentTarget.style.display = 'none' }} />
                <div className="min-w-0">
                  <p className="text-lg font-semibold">{fmtDate(next.booking_date)}</p>
                  <p className="mt-1 flex items-center gap-2 text-sm text-stone-300"><Icon name="clock" className="h-4 w-4" />{fmtTime(next.start_time)} • {next.guest_count} Guest{next.guest_count > 1 ? 's' : ''}</p>
                  {next.restaurant_tables && <span className="mt-2 inline-block rounded-lg bg-white/10 px-3 py-1 text-sm font-medium">Table {next.restaurant_tables.table_number}</span>}
                </div>
              </div>
              <div className="mt-5 flex justify-end">
                {canCancel(next)
                  ? <Link to="/customer/bookings" className="rounded-xl border border-orange-400/70 px-5 py-2.5 text-sm font-semibold text-orange-300 hover:bg-orange-500/10">Cancel Booking</Link>
                  : <Link to="/customer/bookings" className="rounded-xl border border-white/20 px-5 py-2.5 text-sm font-semibold text-stone-200 hover:bg-white/5">Manage Booking</Link>}
              </div>
            </>
          ) : (
            <div className="py-8 text-center text-stone-400"><p>You have no upcoming reservations.</p><Link to="/book" className="cd-btn mt-4">Book a table</Link></div>
          )}
        </Card>

        {/* Right column: offers + quick links */}
        <div className="space-y-5 lg:row-span-2">
          <Card title="Special Offers" icon="gift" delay={5}>
            <div className="space-y-3">
              {OFFERS.map(o => (
                <div key={o.title} className="relative h-36 overflow-hidden rounded-2xl border border-white/10 bg-stone-800">
                  <img src={o.img} alt="" className="absolute inset-y-0 right-0 h-full w-3/5 object-cover" onError={e => { e.currentTarget.style.display = 'none' }} />
                  <div className="absolute inset-0 bg-gradient-to-r from-stone-950 via-stone-950/80 to-transparent" />
                  <div className="relative flex h-full flex-col justify-center p-4">
                    <p className="text-lg font-bold">{o.title}</p>
                    <p className="text-sm text-stone-300">{o.text}</p>
                    <Link to={o.to} className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-1.5 text-sm font-semibold text-stone-950 hover:bg-orange-400">{o.cta} <Icon name="arrow" className="h-4 w-4" /></Link>
                  </div>
                  {o.tag && <span className="absolute right-2 top-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-center text-[11px] font-extrabold leading-tight whitespace-pre-line">{o.tag}</span>}
                </div>
              ))}
            </div>
          </Card>
          <Card title="Quick Links" icon="bolt" delay={6}>
            <div className="grid grid-cols-4 gap-2">
              {QUICK.map(q => (
                <Link key={q.label} to={q.to} className="flex flex-col items-center gap-2 rounded-xl py-2 text-center text-xs text-stone-300 hover:bg-white/5 hover:text-amber-50">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/5"><Icon name={q.icon} className="h-6 w-6" /></span>
                  {q.label}
                </Link>
              ))}
            </div>
          </Card>
        </div>

        {/* Recommended dishes */}
        <div className="lg:col-span-2">
          <Card title="Recommended Dishes" icon="star" link={{ to: '/menu', label: 'View Menu' }} delay={5}>
            {!dishes ? <Skeletons count={1} height="h-40" /> : picks.length === 0 ? <p className="py-6 text-center text-stone-400">The menu is being updated. Please check back soon.</p> : (
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                {picks.map(d => (
                  <div key={d.id} className="overflow-hidden rounded-2xl border border-white/10 bg-stone-950/60">
                    <Img src={dishImg(d)} className="h-28 w-full" />
                    <div className="flex items-end justify-between gap-2 p-3">
                      <div className="min-w-0"><p className="truncate font-semibold">{d.name}</p><p className="text-stone-300">{money(d.price)}</p></div>
                      <button onClick={() => addToCart(d.id)} aria-label={`Add ${d.name} to cart`}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-semibold ${added === d.id ? 'bg-emerald-500 text-stone-950' : 'bg-orange-500 text-stone-950 hover:bg-orange-400'}`}>
                        {added === d.id ? 'Added ✓' : <>Add <Icon name="plus" className="h-4 w-4" /></>}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {added && <p role="status" className="mt-3 text-sm text-emerald-300">Added to your cart. <Link to="/menu" className="underline">Open menu to check out</Link></p>}
          </Card>
        </div>
      </div>
      {(orders.error || bookings.error) && <p role="alert" className="mt-4 text-sm text-red-300">{orders.error || bookings.error}</p>}
    </div>
  )
}