import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabase'

type Dish = { id: string; name: string; description: string | null; price: number; image_url: string | null }
export default function Home({ loggedIn }: { loggedIn: boolean }) {
  const go = useNavigate()
  const [dishes, setDishes] = useState<Dish[]>([])
  const [added, setAdded] = useState('')
  useEffect(() => {
    supabase.from('food_items').select('*').eq('availability', true).limit(4)
      .then(({ data }) => setDishes(data ?? []))
  }, [])
  function add(d: Dish) {
    if (!loggedIn) return go('/login')
    let cart: Record<string, number> = {}
    try { cart = JSON.parse(localStorage.getItem('cart') || '{}') } catch { /* start empty */ }
    cart[d.id] = (cart[d.id] ?? 0) + 1
    localStorage.setItem('cart', JSON.stringify(cart))
    setAdded(`${d.name} added to your cart.`)
  }
  return (
    <>
      <section className="rounded-2xl bg-stone-950 bg-cover bg-center px-6 py-20" style={{ backgroundImage: "linear-gradient(90deg,#0c0a09 35%,#0c0a0966), url('/hero.jpg')" }}>
        <p className="text-orange-400">Welcome to DineFlow</p>
        <h1 className="font-serif text-4xl sm:text-5xl">Exceptional food.<br /><span className="text-orange-400">Unforgettable experience.</span></h1>
        <p className="my-4 max-w-md">Fine dining, great ambience and delicious cuisine.</p>
        <Link to={loggedIn ? '/menu' : '/login'} className="btn mr-3">Explore menu</Link>
        <a href="#book" className="inline-block rounded-lg border border-orange-400 px-4 py-2">Our timings</a>
      </section>
      <div className="card mt-4 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
        {['🍽️ Delicious dishes', '🪑 20 tables', '🕒 Lunch and dinner', '⭐ ₹200 advance'].map(t => <p key={t}>{t}</p>)}
      </div>
      <div className="mt-6">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="!m-0 font-serif">Our popular dishes</h2>
            <Link to={loggedIn ? '/menu' : '/login'} className="rounded-lg border border-orange-400 px-3 py-1">View full menu</Link>
          </div>
          <p role="status" className="text-green-400">{added}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {dishes.map(d => (
              <article key={d.id} className="card flex flex-col !p-0">
                <div className="flex h-44 items-center justify-center overflow-hidden rounded-t-xl bg-stone-700">
                  <img src={d.image_url || `/dishes/${d.name.toLowerCase().replace(/ /g, '-')}.jpg`} alt={d.name} className="h-full w-full object-cover" onError={e => { e.currentTarget.style.display = 'none' }} />
                </div>
                <div className="flex grow flex-col p-3">
                  <b className="font-serif">{d.name}</b>
                  <p className="grow text-sm text-stone-400">{d.description}</p>
                  <p className="my-2 text-lg text-orange-400">₹{d.price}</p>
                  <button className="btn text-sm" onClick={() => add(d)}>{loggedIn ? 'Add to cart' : 'Login to add'}</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
      <section id="book" className="mt-10">
        <h2 className="!mt-0 text-center font-serif">Our timings</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[['☀️', 'Lunch', '12:30 PM – 3:30 PM', 'from-orange-500 to-amber-300 text-stone-950'], ['🌙', 'Dinner', '7:30 PM – 10:30 PM', 'from-indigo-950 to-stone-800 text-amber-50']].map(([icon, name, time, colors]) => (
            <div key={name} className={`rounded-3xl bg-gradient-to-br p-8 text-center ${colors}`}>
              <p className="text-5xl">{icon}</p>
              <p className="mt-2 font-serif text-2xl font-bold">{name}</p>
              <p className="text-xl">{time}</p>
                          </div>
          ))}
        </div>
      </section>
      <footer className="mt-12 border-t border-stone-700 py-4 text-sm">© DineFlow. Good food, good mood.</footer>
    </>
  )
}
