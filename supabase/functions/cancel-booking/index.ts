import { db, razorpay, reply, serve } from '../_shared/common.ts'

serve(async (userId, { booking_id }) => {
  const { data: refund, error } = await db.rpc('cancel_booking', { p_customer: userId, p_booking: booking_id })
  if (error) return reply({ error: error.message }, 409)
  const { data: pay } = await db.from('payments').select('razorpay_payment_id,amount').eq('id', refund.payment_id).single()
  try {
    const r = await razorpay(`payments/${pay!.razorpay_payment_id}/refund`, { amount: Math.round(refund.refund_amount * 100) })
    await db.from('refunds').update({ razorpay_refund_id: r.id, refund_status: r.status === 'processed' ? 'completed' : 'processing' }).eq('id', refund.id)
    const state = Number(refund.refund_amount) < Number(pay!.amount) ? 'partially_refunded' : 'refunded'
    await db.from('payments').update({ payment_status: state }).eq('id', refund.payment_id)
    await db.from('table_bookings').update({ payment_status: state }).eq('id', booking_id)
    return reply({ message: `Cancelled. ₹${refund.refund_amount} refund started.` })
  } catch {
    await db.from('refunds').update({ refund_status: 'failed' }).eq('id', refund.id)
    return reply({ message: 'Cancelled, but the refund failed. Please contact the restaurant.' })
  }
})
