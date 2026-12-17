import { db, razorpay, reply, secret, serve } from '../_shared/common.ts'

serve(async (userId, { razorpay_order_id: order, razorpay_payment_id: payment, razorpay_signature: signature }) => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${order}|${payment}`))
  const expected = [...new Uint8Array(mac)].map(b => b.toString(16).padStart(2, '0')).join('')
  if (expected !== signature) return reply({ error: 'Payment verification failed.' }, 400)
  const { data: row } = await db.from('payments').select('order_id').eq('razorpay_order_id', order).eq('customer_id', userId).single()
  if (!row) return reply({ error: 'Order not found.' }, 404)
  let info = await razorpay(`payments/${payment}`)
  if (info.status === 'authorized') info = await razorpay(`payments/${payment}/capture`, { amount: info.amount, currency: 'INR' })
  if (info.status !== 'captured') return reply({ error: 'Payment not completed.' }, 402)
  if (row.order_id) {
    const done = await db.rpc('confirm_order', { p_order: order, p_payment: payment })
    if (done.error) throw done.error
    return reply({ reference: done.data })
  }
  const { data, error } = await db.rpc('confirm_booking', { p_order: order, p_payment: payment })
  if (error) {
    if (error.code !== '23P01') throw error
    // The hold ran out and someone else took the table: return the money.
    await razorpay(`payments/${payment}/refund`, {})
    await db.from('payments').update({ payment_status: 'refunded', razorpay_payment_id: payment }).eq('razorpay_order_id', order)
    return reply({ error: 'The table was taken. Your payment is being refunded.' }, 409)
  }
  return reply({ reference: data })
})
