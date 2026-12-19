import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../services/supabase'

export const IST = 'Asia/Kolkata'

export type Profile = {
  full_name: string
  email: string
  phone: string | null
  role: 'customer' | 'admin'
  is_active: boolean
  created_at: string
}
export type CustomerCtx = { userId: string; profile: Profile; refreshProfile: () => Promise<void> }

export type OrderItem = { food_name: string; quantity: number; total_price: number }
export type Order = {
  id: string
  order_reference: string
  subtotal: number
  tax_amount: number
  total_amount: number
  payment_status: string
  payment_method: string
  order_status: string
  created_at: string
  table_id: string | null
  delivery_address: string | null
  restaurant_tables: { table_number: number } | null
  food_order_items: OrderItem[]
}
type Refund = { refund_amount: number; refund_status: string }
export type Booking = {
  id: string
  booking_reference: string
  booking_date: string
  start_time: string
  guest_count: number
  amount_paid: number
  booking_status: string
  payment_status: string
  restaurant_tables: { table_number: number } | null
  refunds: Refund | Refund[] | null
}

/* ---------- formatting (always Indian Standard Time) ---------- */
export const money = (n: number | string) => `₹${Number(n).toLocaleString('en-IN')}`
export const fmtDate = (d: string) =>
  new Date(`${d}T00:00:00+05:30`).toLocaleDateString('en-IN', { timeZone: IST, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
export const fmtTime = (t: string) => new Date(`2000-01-01T${t}`).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
export const fmtStamp = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { timeZone: IST, day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit' })
export const greeting = () => {
  const h = Number(new Date().toLocaleString('en-IN', { timeZone: IST, hour: 'numeric', hour12: false })) % 24
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

/* ---------- orders ---------- */
export const ORDER_STEPS = [
  { key: 'pending', label: 'Received' },
  { key: 'confirmed', label: 'Accepted' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
  { key: 'served', label: 'Completed' },
]
export const isActiveOrder = (o: Order) => o.order_status !== 'served' && o.order_status !== 'cancelled'

export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'neutral'
export function payInfo(o: Order): { label: string; tone: Tone } {
  if (o.payment_status === 'paid') return { label: 'Paid', tone: 'good' }
  if (o.payment_status === 'failed') return { label: 'Payment failed', tone: 'bad' }
  if (o.payment_status === 'refunded' || o.payment_status === 'partially_refunded') return { label: 'Refunded', tone: 'info' }
  if (o.payment_method === 'cod') return { label: o.table_id ? 'Pay cash at the table' : 'Cash on delivery', tone: 'warn' }
  return { label: 'Awaiting payment confirmation', tone: 'warn' }
}
export const orderKind = (o: Order) =>
  o.restaurant_tables ? `Dine-in · Table ${o.restaurant_tables.table_number}` : o.delivery_address ? 'Home delivery' : 'Online order'

/* ---------- bookings ---------- */
export const startsAt = (b: Booking) => new Date(`${b.booking_date}T${b.start_time.slice(0, 8)}+05:30`).getTime()
export const isUpcoming = (b: Booking) => (b.booking_status === 'pending' || b.booking_status === 'confirmed') && startsAt(b) > Date.now()
export const canCancel = (b: Booking) => b.booking_status === 'confirmed' && startsAt(b) > Date.now()
// Same rule the database applies: full ₹200 back at 2 hours or more before, otherwise ₹100.
export const refundIfCancelledNow = (b: Booking) => (startsAt(b) - Date.now() >= 2 * 3600_000 ? 200 : 100)
export const refundsOf = (b: Booking): Refund[] => [b.refunds].flat().filter(Boolean) as Refund[]
export const BOOKING_LABEL: Record<string, { label: string; tone: Tone }> = {
  pending: { label: 'Awaiting payment check', tone: 'warn' },
  confirmed: { label: 'Confirmed', tone: 'good' },
  completed: { label: 'Completed', tone: 'info' },
  cancelled: { label: 'Cancelled', tone: 'bad' },
  expired: { label: 'Expired', tone: 'neutral' },
}

/* ---------- data: always filtered by the signed-in customer, and RLS enforces it again on the server ---------- */
const fetchOrders = (uid: string) =>
  supabase.from('food_orders')
    .select('*, restaurant_tables(table_number), food_order_items(food_name,quantity,total_price)')
    .eq('customer_id', uid)
    .order('created_at', { ascending: false })

const fetchBookings = (uid: string) =>
  supabase.from('table_bookings')
    .select('*, restaurant_tables(table_number), refunds(refund_amount,refund_status)')
    .eq('customer_id', uid)
    .neq('booking_status', 'expired')
    .order('booking_date', { ascending: false })
    .order('start_time', { ascending: false })

type Fetcher = (uid: string) => PromiseLike<{ data: any[] | null; error: { message: string } | null }>

function useLiveRows<T>(userId: string, table: 'food_orders' | 'table_bookings', fetcher: Fetcher) {
  const [rows, setRows] = useState<T[]>()
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const reload = useCallback(() => setTick(t => t + 1), [])

  useEffect(() => {
    let alive = true
    fetcher(userId).then(res => {
      if (!alive) return
      setRows((res.data ?? []) as T[])
      setError(res.error?.message ?? '')
    })
    return () => { alive = false }
  }, [userId, tick])

  useEffect(() => {
    // Realtime pushes only this customer's rows; the timer is a fallback if realtime is off.
    const channel = supabase.channel(`cd-${table}-${userId}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table, filter: `customer_id=eq.${userId}` }, reload)
      .subscribe()
    const timer = setInterval(reload, 15000)
    return () => { clearInterval(timer); supabase.removeChannel(channel) }
  }, [userId, table, reload])

  return { rows, error, reload }
}

export const useOrders = (userId: string) => useLiveRows<Order>(userId, 'food_orders', fetchOrders)
export const useBookings = (userId: string) => useLiveRows<Booking>(userId, 'table_bookings', fetchBookings)
