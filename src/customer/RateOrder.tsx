import { useEffect, useState } from 'react'
import { supabase } from '../services/supabase'

export default function RateOrder({ orderId }: { orderId: string }) {
  const [items, setItems] = useState<{ food_item_id: string; food_name: string }[]>([])
  const [stars, setStars] = useState<Record<string, number>>({})
  const [msg, setMsg] = useState('')
  useEffect(() => {
    supabase.from('food_order_items').select('food_item_id,food_name').eq('order_id', orderId)
      .then(({ data }) => setItems((data ?? []).filter(i => i.food_item_id)))
    supabase.from('ratings').select('food_item_id,stars').eq('order_id', orderId)
      .then(({ data }) => setStars(Object.fromEntries((data ?? []).map(r => [r.food_item_id, r.stars]))))
  }, [orderId])
  async function rate(id: string, n: number) {
    const { error } = await supabase.from('ratings').insert({ order_id: orderId, food_item_id: id, stars: n })
    if (error) return setMsg(error.message)
    setStars(s => ({ ...s, [id]: n }))
  }
  return (
    <div className="border-t border-white/5 p-5 text-sm">
      <p className="mb-2 text-stone-400">Rate your dishes</p>
      {items.map(i => (
        <div key={i.food_item_id} className="flex items-center justify-between gap-3">
          <span>{i.food_name}</span>
          <span>{[1, 2, 3, 4, 5].map(n => (
            <button key={n} aria-label={`${n} stars for ${i.food_name}`} disabled={!!stars[i.food_item_id]} onClick={() => rate(i.food_item_id, n)}
              className={`p-1 text-xl ${n <= (stars[i.food_item_id] ?? 0) ? 'text-amber-400' : 'text-stone-600'}`}>★</button>
          ))}</span>
        </div>
      ))}
      <p role="alert" className="text-red-300">{msg}</p>
    </div>
  )
}
