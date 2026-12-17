import { db, keyId, razorpay, reply, serve } from '../_shared/common.ts'

serve(async (userId, { items }) => {
  const entries = Object.entries(items ?? {}) as [string, number][]
  if (!entries.length || entries.length > 50 || entries.some(([, q]) => !Number.isInteger(q) || q < 1 || q > 50)) return reply({ error: 'Check your cart.' }, 400)
  const { data: foods, error } = await db.from('food_items').select('id,name,price').in('id', entries.map(([id]) => id)).eq('availability', true)
  if (error) throw error
  if (foods.length !== entries.length) return reply({ error: 'A dish is no longer available. Remove it from your cart.' }, 409)
  const lines = foods.map(f => ({ food_item_id: f.id, food_name: f.name, quantity: items[f.id], unit_price: Number(f.price), total_price: Number(f.price) * items[f.id] }))
  const subtotal = lines.reduce((s, l) => s + l.total_price, 0)
  const tax = Math.round(subtotal * 5) / 100
  const total = Math.round((subtotal + tax) * 100) / 100
  const { data: order, error: oe } = await db.from('food_orders').insert({ customer_id: userId, subtotal, tax_amount: tax, total_amount: total }).select().single()
  if (oe) throw oe
  const { error: ie } = await db.from('food_order_items').insert(lines.map(l => ({ ...l, order_id: order.id })))
  if (ie) throw ie
  const rz = await razorpay('orders', { amount: Math.round(total * 100), currency: 'INR', receipt: order.order_reference })
  const { error: pe } = await db.from('payments').insert({ customer_id: userId, order_id: order.id, razorpay_order_id: rz.id, amount: total })
  if (pe) throw pe
  return reply({ order_id: rz.id, amount: rz.amount, key: keyId })
})
