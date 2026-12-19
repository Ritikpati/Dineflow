import { useEffect, useState } from 'react'
import { supabase } from './supabase'

type Hours = { tz: string; lunch: [string, string]; dinner: [string, string] }
// Used until the real times load from restaurant_settings (or if they cannot be loaded).
const DEFAULTS: Hours = { tz: 'Asia/Kolkata', lunch: ['09:30', '18:00'], dinner: ['19:30', '22:30'] }

const mins = (t: string) => { const [h, m] = t.split(':'); return Number(h) * 60 + Number(m) }
const label = (t: string) => new Date(`2000-01-01T${t}`).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

export type OrderHours = {
  open: boolean
  /** Short line for badges, e.g. "Lunch service · orders open until 3:30 PM" or "Ordering closed · Dinner opens 7:30 PM" */
  short: string
  /** Full sentence for banners and error messages */
  message: string
}

export function evaluate(h: Hours, now = new Date()): OrderHours {
  const clock = now.toLocaleTimeString('en-GB', { timeZone: h.tz, hour12: false, hour: '2-digit', minute: '2-digit' })
  const cur = (Number(clock.slice(0, 2)) % 24) * 60 + Number(clock.slice(3, 5))
  const slots: [string, string, string][] = [['Lunch', ...h.lunch], ['Dinner', ...h.dinner]]
  for (const [name, start, end] of slots)
    if (cur >= mins(start) && cur < mins(end)) return { open: true, short: `${name} service · orders open until ${label(end)}`, message: '' }
  const next = slots.find(([, start]) => mins(start) > cur) ?? slots[0]
  const when = mins(next[1]) > cur ? 'today' : 'tomorrow'
  return {
    open: false,
    short: `Ordering closed · ${next[0]} opens ${label(next[1])}`,
    message: `Food orders are open only during lunch (${label(h.lunch[0])} – ${label(h.lunch[1])}) and dinner (${label(h.dinner[0])} – ${label(h.dinner[1])}). ${next[0]} opens ${when} at ${label(next[1])}.`,
  }
}

/** Live "is the kitchen taking orders right now?" Re-checks every 30 seconds. */
export function useOrderHours(): OrderHours {
  const [hours, setHours] = useState<Hours>(DEFAULTS)
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    supabase.from('restaurant_settings').select('timezone,lunch_start,lunch_end,dinner_start,dinner_end').limit(1).maybeSingle()
      .then(({ data }) => {
        if (data) setHours({ tz: data.timezone, lunch: [data.lunch_start.slice(0, 5), data.lunch_end.slice(0, 5)], dinner: [data.dinner_start.slice(0, 5), data.dinner_end.slice(0, 5)] })
      })
  }, [])
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t) }, [])
  return evaluate(hours, now)
}