import { db, keyId, razorpay, reply, serve } from '../_shared/common.ts'

serve(async (userId, { table_id, date, start, guests }) => {
  if (!table_id || !/^\d{4}-\d\d-\d\d$/.test(date) || !/^\d\d:\d\d$/.test(start) || !Number.isInteger(guests) || guests < 1) return reply({ error: 'Check your booking details.' }, 400)
  // One unpaid hold per customer.
  await db.from('table_bookings').update({ booking_status: 'expired' }).eq('customer_id', userId).eq('booking_status', 'pending')
  const { data: booking, error } = await db.rpc('create_booking_hold', { p_customer: userId, p_table: table_id, p_date: date, p_start: start, p_guests: guests })
  if (error) return reply({ error: error.code === '23P01' ? 'That table was just booked. Choose another.' : error.message }, 409)
  const { data: s, error: se } = await db.from('restaurant_settings').select('minimum_booking_payment').single()
  if (se) throw se
  const amount = Number(s.minimum_booking_payment)
  const order = await razorpay('orders', { amount: Math.round(amount * 100), currency: 'INR', receipt: booking.booking_reference })
  const { error: pe } = await db.from('payments').insert({ customer_id: userId, booking_id: booking.id, razorpay_order_id: order.id, amount })
  if (pe) throw pe
  return reply({ order_id: order.id, amount: order.amount, key: keyId })
})
