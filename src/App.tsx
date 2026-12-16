import { useEffect, useState } from 'react'
import { supabase } from './services/supabase'

type Table = { id: string; table_number: number; seating_capacity: number; table_type: string }

export default function App() {
  const [tables, setTables] = useState<Table[]>([])
  const [status, setStatus] = useState('Loading tables…')
  useEffect(() => {
    supabase.from('restaurant_tables').select('id,table_number,seating_capacity,table_type')
      .eq('is_active', true).order('table_number')
      .then(({ data, error }) => {
        if (error) return setStatus(`Could not load tables: ${error.message}`)
        setTables(data)
        setStatus(data.length ? '' : 'No tables yet. Run the database migration.')
      })
  }, [])
  return (
    <main className="min-h-screen bg-stone-900 p-6 text-amber-50">
      <h1 className="mb-4 text-3xl font-bold">DineFlow tables</h1>
      {status && <p>{status}</p>}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {tables.map(t => (
          <li key={t.id} className="rounded-lg border border-amber-500 p-4">
            <b>Table {t.table_number}</b>
            <p>{t.seating_capacity} seats, {t.table_type}</p>
          </li>
        ))}
      </ul>
    </main>
  )
}
