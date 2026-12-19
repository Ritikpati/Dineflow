import { Link, useOutletContext } from 'react-router-dom'
import { Avatar, Badge, Icon, LiveDot, OrderTracker, Skeletons, rise } from './ui'
import { useOrderHours } from '../services/orderHours'
import {
  BOOKING_LABEL, fmtDate, fmtStamp, fmtTime, greeting, isActiveOrder, isUpcoming, money, orderKind, payInfo, startsAt,
  useBookings, useOrders, type CustomerCtx,
} from './shared'

const ACTIONS = [
  { to: '/menu', img: '/order-food.jpg', icon: 'fork', title: 'Order Food', text: 'Browse the menu, add your favourites and have them sent to the kitchen.', cta: 'Start ordering' },
  { to: '/book', img: '/book-table.jpg', icon: 'table', title: 'Book a Table', text: 'Pick a date, time and your favourite spot in the dining room.', cta: 'Reserve now' },
] as const

export default function CustomerDashboard() {
  const { userId, profile } = useOutletContext<CustomerCtx>()
  const orders = useOrders(userId)
  const bookings = useBookings(userId)
  const first = profile.full_name.trim().split(' ')[0] || 'Guest'
  const hours = useOrderHours()

  const active = orders.rows?.filter(isActiveOrder) ?? []
  const liveOrder = active[0]
  const upcoming = (bookings.rows?.filter(isUpcoming) ?? []).sort((a, b) => startsAt(a) - startsAt(b))
  const next = upcoming[0]
  const loading = !orders.rows || !bookings.rows

  const stats = [
    { label: 'Active orders', value: active.length, icon: 'orders', to: '/customer/orders' },
    { label: 'Upcoming bookings', value: upcoming.length, icon: 'calendar', to: '/customer/bookings' },
    { label: 'Orders placed', value: orders.rows?.length ?? 0, icon: 'fork', to: '/customer/orders' },
  ] as const

  return (
    <div>
      {/* Welcome */}
      <section className="cd-rise relative overflow-hidden rounded-3xl border border-white/10 bg-stone-900 bg-cover bg-center"
        style={{ backgroundImage: "linear-gradient(100deg, #0c0a09f2 25%, #0c0a0999 70%, #0c0a0966), url('/hero.jpg')" }}>
        <div className="flex items-center justify-between gap-5 p-6 sm:p-10">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[.25em] text-orange-300">{greeting()}</p>
            <h1 className="cd-h1 mt-2">Welcome back, <span className="text-orange-400">{first}</span></h1>
            <p className="mt-3 max-w-lg text-stone-300">Your table is waiting and the kitchen is ready. What would you like to do today?</p>
          </div>
          <Link to="/customer/profile" aria-label="Open your profile" className="shrink-0 rounded-full transition hover:scale-105">
            <Avatar initials={first[0]?.toUpperCase() ?? '?'} className="h-20 w-20 text-2xl shadow-2xl shadow-black/60 ring-4 ring-orange-400/70 sm:h-36 sm:w-36 sm:text-5xl" />
          </Link>
        </div>
      </section>

      {/* Two primary actions */}
      <section className="mt-6 grid gap-5 sm:grid-cols-2" aria-label="Quick actions">
        {ACTIONS.map((a, i) => (
          <Link key={a.to} to={a.to} style={rise(i + 1)} className="cd-rise cd-lift group relative block h-64 overflow-hidden rounded-3xl border border-white/10 bg-stone-900 sm:h-80">
            <img src={a.img} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110" onError={e => { e.currentTarget.style.display = 'none' }} />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/55 to-stone-950/5" />
            <div className="relative flex h-full flex-col justify-end p-6 sm:p-7">
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-500/90 text-stone-950 shadow-lg shadow-orange-500/30"><Icon name={a.icon} /></span>
                {a.to === '/menu' && <Badge tone={hours.open ? 'good' : 'warn'}>{hours.short}</Badge>}
              </div>
              <p className="cd-serif text-3xl font-bold sm:text-4xl">{a.title}</p>
              <p className="mt-1 max-w-sm text-sm text-stone-300">{a.text}</p>
              <span className="mt-4 inline-flex items-center gap-2 font-semibold text-orange-300 transition-all group-hover:gap-3">{a.cta} <Icon name="arrow" className="h-4 w-4" /></span>
            </div>
          </Link>
        ))}
      </section>

      {/* Quick stats */}
      <section className="mt-6 grid grid-cols-3 gap-3 sm:gap-5" aria-label="Summary">
        {stats.map((s, i) => (
          <Link key={s.label} to={s.to} style={rise(i + 3)} className="cd-rise cd-glass cd-lift p-4 sm:p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-500/15 text-orange-300"><Icon name={s.icon} className="h-4 w-4" /></span>
            <p className="cd-serif mt-3 text-3xl font-bold sm:text-4xl">{loading ? '–' : s.value}</p>
            <p className="text-xs text-stone-400 sm:text-sm">{s.label}</p>
          </Link>
        ))}
      </section>

      {loading ? <div className="mt-6"><Skeletons count={1} height="h-56" /></div> : (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {/* Live order */}
          <section className="cd-rise cd-glass p-5 sm:p-6" style={rise(6)}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="cd-h2">Live order</h2>
              {liveOrder ? <LiveDot /> : <Link to="/customer/orders" className="text-sm text-orange-300">All orders</Link>}
            </div>
            {liveOrder ? (
              <>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                  <div><p className="font-semibold">{liveOrder.order_reference}</p><p className="text-sm text-stone-400">{orderKind(liveOrder)} · {fmtStamp(liveOrder.created_at)}</p></div>
                  <div className="text-right"><p className="cd-serif text-xl font-bold text-orange-300">{money(liveOrder.total_amount)}</p><Badge tone={payInfo(liveOrder).tone}>{payInfo(liveOrder).label}</Badge></div>
                </div>
                <OrderTracker status={liveOrder.order_status} />
                <Link to="/customer/orders" className="cd-btn-ghost mt-6 w-full">View order details</Link>
              </>
            ) : (
              <div className="py-6 text-center text-stone-400">
                <p>No orders in progress.</p>
                <Link to="/menu" className="cd-btn mt-4">Order food</Link>
              </div>
            )}
          </section>

          {/* Next reservation */}
          <section className="cd-rise cd-glass p-5 sm:p-6" style={rise(7)}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="cd-h2">Next reservation</h2>
              <Link to="/customer/bookings" className="text-sm text-orange-300">All bookings</Link>
            </div>
            {next ? (
              <>
                <div className="flex items-start gap-4">
                  <div className="w-16 shrink-0 rounded-2xl bg-gradient-to-b from-orange-500 to-amber-400 py-2 text-center text-stone-950">
                    <p className="text-[11px] font-bold uppercase">{new Date(`${next.booking_date}T00:00:00+05:30`).toLocaleDateString('en-IN', { month: 'short', timeZone: 'Asia/Kolkata' })}</p>
                    <p className="cd-serif text-3xl font-bold leading-none">{new Date(`${next.booking_date}T00:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', timeZone: 'Asia/Kolkata' })}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold">{fmtDate(next.booking_date)}</p>
                    <p className="text-sm text-stone-300">{fmtTime(next.start_time)} · {next.guest_count} guest{next.guest_count > 1 ? 's' : ''}{next.restaurant_tables && ` · Table ${next.restaurant_tables.table_number}`}</p>
                    <div className="mt-2"><Badge tone={BOOKING_LABEL[next.booking_status]?.tone ?? 'neutral'}>{BOOKING_LABEL[next.booking_status]?.label ?? next.booking_status}</Badge></div>
                  </div>
                </div>
                <Link to="/customer/bookings" className="cd-btn-ghost mt-6 w-full">Manage booking</Link>
              </>
            ) : (
              <div className="py-6 text-center text-stone-400">
                <p>You have no upcoming reservations.</p>
                <Link to="/book" className="cd-btn mt-4">Book a table</Link>
              </div>
            )}
          </section>
        </div>
      )}
      {(orders.error || bookings.error) && <p role="alert" className="mt-4 text-sm text-red-300">{orders.error || bookings.error}</p>}
    </div>
  )
}
