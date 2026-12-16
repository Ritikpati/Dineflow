import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/supabase'

type Dish = { id: string; name: string; description: string | null; price: number; image_url: string | null }
export default function Home({ loggedIn }: { loggedIn: boolean }) {
  const [dishes, setDishes] = useState<Dish[]>([])
  useEffect(() => {
    supabase.from('food_items').select('*').eq('availability', true).limit(4)
      .then(({ data }) => setDishes(data ?? []))
  }, [])
  return (
    <>
      <section className="rounded-2xl bg-stone-950 bg-cover bg-center px-6 py-20" style={{ backgroundImage: "linear-gradient(90deg,#0c0a09 35%,#0c0a0966), url('/hero.jpg')" }}>
        <p className="text-orange-400">Welcome to DineFlow</p>
        <h1 className="font-serif text-4xl sm:text-5xl">Exceptional food.<br /><span className="text-orange-400">Unforgettable experience.</span></h1>
        <p className="my-4 max-w-md">Fine dining, great ambience and delicious cuisine.</p>
        <Link to={loggedIn ? '/menu' : '/login'} className="btn mr-3">Explore menu</Link>
        <a href="#book" className="inline-block rounded-lg border border-orange-600 px-4 py-2">Our timings</a>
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
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {dishes.map(d => (
              <article key={d.id} className="card flex flex-col !p-0">
                <div className="flex h-44 items-center justify-center overflow-hidden rounded-t-xl bg-stone-700">
                  <img src={d.image_url || `/dishes/${d.name.toLowerCase().replace(/ /g, '-')}.jpg`} alt={d.name} className="h-full w-full object-cover" onError={e => { e.currentTarget.style.display = 'none' }} />
                </div>
                <div className="flex grow flex-col p-3">
                  <b className="font-serif">{d.name}</b>
                  <p className="grow text-sm text-stone-400">{d.description}</p>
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
            <div key={name} className={`flex flex-wrap items-center justify-center gap-4 rounded-2xl bg-gradient-to-br p-3 ${colors}`}>
              <p className="text-2xl">{icon}</p>
              <p className="font-serif text-lg font-bold">{name}</p>
              <p className="text-sm">{time}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-10 grid items-center gap-8 rounded-3xl bg-gradient-to-br from-orange-950/60 to-stone-900 p-6 md:grid-cols-2 md:p-10">
        <div>
          <h2 className="!mt-0 font-serif">Good food tastes better together</h2>
          <p>Craving a hot plate of biryani, a crisp dosa or a rich North Indian curry? At DineFlow in Nilgiri, Balasore, you don’t have to choose just one.</p>
          <p className="my-4">Come for a relaxed lunch or a special dinner with family and friends. Reserve your table with a ₹200 advance.</p>
          <Link to={loggedIn ? '/menu' : '/login'} className="btn">See what’s cooking</Link>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <img src="/dishes/good-food.jpg" alt="Chicken biryani" className="col-span-2 h-48 w-full rounded-2xl object-cover" />
          {/* <img src="/dishes/masala-dosa.jpg" alt="Masala dosa" className="h-32 w-full rounded-2xl object-cover" />
          <img src="/dishes/paneer-tikka.jpg" alt="Paneer tikka" className="h-32 w-full rounded-2xl object-cover" /> */}
        </div>
      </section>
      <section className="mt-10">
        <h2 className="text-center font-serif">Explore our categories</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {['🥗 Starters', '🍛 Main Course', '🍚 Biryani', '🥡 Chinese', '🥞 South Indian', '🫓 North Indian', '🍮 Desserts', '🥤 Beverages', '🍔 Fast Food', '⭐ Special Items'].map(c => {
            const [icon, ...name] = c.split(' ')
            return (
              <Link key={c} to={loggedIn ? '/menu' : '/login'} className="card group text-center transition hover:-translate-y-1 hover:!border-orange-400 hover:bg-orange-950/40">
                <span className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-orange-500/15 text-3xl transition group-hover:scale-110">{icon}</span>
                <b className="font-serif">{name.join(' ')}</b>
              </Link>
            )
          })}
        </div>
      </section>
      <section className="mt-10">
        <h2 className="text-center font-serif">How table booking works</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {[['Choose', 'Pick your date, time and table.'], ['Pay', 'Pay a ₹200 advance.'], ['Dine', 'Arrive on time and enjoy your meal.']].map(([t, d], i) => (
            <div key={t} className="card text-center">
              <span className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-orange-500 text-xl font-bold text-stone-950">{i + 1}</span>
              <b className="font-serif text-lg">{t}</b>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-10">
        <h2 className="text-center font-serif">Cancellation policy</h2>
        <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2">
          {[['✅', '₹200 refund', 'Cancel 2 hours or more before your booking.', 'border-green-500/40 bg-green-950/30'], ['⏰', '₹100 refund', 'Cancel less than 2 hours before your booking.', 'border-amber-500/40 bg-amber-950/30']].map(([icon, title, text, colors]) => (
            <div key={title} className={`rounded-2xl border p-5 text-center ${colors}`}>
              <p className="text-3xl">{icon}</p>
              <p className="my-1 font-serif text-2xl font-bold">{title}</p>
              <p className="text-sm text-stone-300">{text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-10">
        <h2 className="text-center font-serif">Contact us</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {[['📍', 'Visit us', 'Nilgiri, Balasore, 756040', 'https://www.google.com/maps/search/?api=1&query=Nilgiri+Balasore+756040'], ['📞', 'Call us', '+91-9348520919', 'tel:+919348520919'], ['✉️', 'Email us', 'ritikranjanpati@gmail.com', 'mailto:ritikranjanpati@gmail.com']].map(([icon, title, text, href]) => (
            <a key={title} href={href} target={href.startsWith('https') ? '_blank' : undefined} rel="noreferrer" className="card text-center transition hover:-translate-y-1 hover:!border-orange-400">
              <span className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-orange-500/15 text-2xl">{icon}</span>
              <b className="block font-serif text-lg">{title}</b>
              <span className="break-all text-sm text-stone-300">{text}</span>
            </a>
          ))}
        </div>
      </section>
      <footer className="mt-12 border-t border-stone-700 py-6 text-center">
        <p className="font-serif text-2xl font-bold">Dine<span className="text-orange-500">Flow</span></p>
        <p className="text-orange-400">Good food, good mood.</p>
        <p className="mt-2 text-sm text-stone-400">© {new Date().getFullYear()} DineFlow. All rights reserved.</p>
      </footer>
    </>
  )
}