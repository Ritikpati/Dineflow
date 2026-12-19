import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../services/supabase'
import { Badge, Empty, Icon, LiveDot, PageHead, Skeletons, rise } from './ui'
import {
  BOOKING_LABEL, canCancel, fmtDate, fmtTime, isUpcoming, money, refundIfCancelledNow, refundsOf, startsAt, useBookings,
  type Booking, type CustomerCtx,
} from './shared'

type Tab = 'upcoming' | 'past' | 'cancelled'

export default function CustomerBookings() {
  const { userId } = useOutletContext<CustomerCtx>()
  const { rows, error, reload } = useBookings(userId)
  const [tab, setTab] = useState<Tab>('upcoming')
  const [target, setTarget] = useState<Booking | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)

  const cancelled = rows?.filter(b => b.booking_status === 'cancelled') ?? []
  const upcoming = (rows?.filter(isUpcoming) ?? []).sort((a, b) => startsAt(a) - startsAt(b))
  const past = rows?.filter(b => b.booking_status !== 'cancelled' && !isUpcoming(b)) ?? []
  const lists = { upcoming, past, cancelled }
  const shown = lists[tab]

  async function confirmCancel() {
    if (!target) return
    setBusy(true)
    // The database re-checks that this booking belongs to the signed-in customer and is still cancellable.
    const { data, error } = await supabase.rpc('cancel_my_booking', { p_booking: target.id })
    setBusy(false)
    setTarget(null)
    setNote(error ? { ok: false, text: error.message } : { ok: true, text: `Booking cancelled. Your ${money(data as number)} refund will be sent to you by UPI.` })
    reload()
  }

  return (
    <div>
      <PageHead title="My Bookings" sub="Your reservations at DineFlow." right={<LiveDot label="Updating live" />} />

      <div className="cd-rise mb-5 inline-flex rounded-2xl border border-white/10 bg-white/5 p-1" role="tablist" style={rise(1)}>
        {(['upcoming', 'past', 'cancelled'] as const).map(t => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize ${tab === t ? 'bg-orange-500 text-stone-950' : 'text-stone-400 hover:text-amber-50'}`}>
            {t} <span className="opacity-70">({lists[t].length})</span>
          </button>
        ))}
      </div>

      {note && <p role="status" className={`cd-pop mb-4 rounded-2xl border px-4 py-3 text-sm ${note.ok ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200' : 'border-red-400/30 bg-red-500/10 text-red-200'}`}>{note.text}</p>}
      {error && <p role="alert" className="mb-4 text-sm text-red-300">{error}</p>}

      {!rows ? <Skeletons count={3} height="h-44" /> : !shown.length ? (
        <Empty icon="calendar" title={`No ${tab} bookings`} text="Reserve a table and it will show up here." to="/book" action="Book a table" />
      ) : (
        <div className="space-y-5">
          {shown.map((b, i) => {
            const st = BOOKING_LABEL[b.booking_status] ?? { label: b.booking_status, tone: 'neutral' as const }
            const day = new Date(`${b.booking_date}T00:00:00+05:30`)
            return (
              <article key={b.id} style={rise(Math.min(i, 5))} className="cd-rise cd-glass p-5">
                <div className="flex gap-4">
                  <div className="h-20 w-20 shrink-0 rounded-2xl bg-gradient-to-b from-orange-500 to-amber-400 py-2.5 text-center text-stone-950">
                    <p className="text-xs font-bold uppercase">{day.toLocaleDateString('en-IN', { month: 'short', timeZone: 'Asia/Kolkata' })}</p>
                    <p className="cd-serif text-3xl font-bold leading-none">{day.toLocaleDateString('en-IN', { day: 'numeric', timeZone: 'Asia/Kolkata' })}</p>
                    <p className="mt-1 text-[10px] font-semibold uppercase opacity-70">{day.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' })}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="cd-serif text-lg font-bold">{b.booking_reference}</p>
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-4">
                      <Detail icon="calendar" label="Date" value={fmtDate(b.booking_date)} />
                      <Detail icon="clock" label="Time" value={fmtTime(b.start_time)} />
                      <Detail icon="users" label="Guests" value={String(b.guest_count)} />
                      <Detail icon="table" label="Table" value={b.restaurant_tables ? `Table ${b.restaurant_tables.table_number}` : '—'} />
                    </dl>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-4">
                  <div className="text-sm text-stone-400">
                    <span className="inline-flex items-center gap-2"><Icon name="card" className="h-4 w-4" />Advance paid: <b className="text-stone-200">{money(b.amount_paid)}</b></span>
                    {refundsOf(b).map((r, k) => <p key={k} className="mt-1 text-xs text-sky-300">Refund {money(r.refund_amount)} · {r.refund_status}</p>)}
                  </div>
                  {canCancel(b) && <button className="cd-btn-ghost cd-btn-danger" onClick={() => setTarget(b)}>Cancel booking</button>}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {target && (
        <div className="cd-fade fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={() => !busy && setTarget(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="cancel-title" className="cd-pop cd-glass w-full max-w-md !bg-stone-900 p-6" onClick={e => e.stopPropagation()}>
            <p id="cancel-title" className="cd-serif text-2xl font-bold">Cancel this booking?</p>
            <p className="mt-2 text-sm text-stone-300">{target.booking_reference} · {fmtDate(target.booking_date)} at {fmtTime(target.start_time)}{target.restaurant_tables && ` · Table ${target.restaurant_tables.table_number}`}</p>
            <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-sm text-amber-200">
              If you cancel now you will get <b>{money(refundIfCancelledNow(target))}</b> back. Cancelling 2 hours or more before the booking refunds ₹200, otherwise ₹100.
            </p>
            <div className="mt-6 flex gap-3">
              <button className="cd-btn-ghost flex-1" disabled={busy} onClick={() => setTarget(null)}>Keep booking</button>
              <button className="cd-btn flex-1 !bg-none !bg-red-500 !text-white" disabled={busy} onClick={confirmCancel}>{busy ? 'Cancelling…' : 'Yes, cancel'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Detail({ icon, label, value }: { icon: 'calendar' | 'clock' | 'users' | 'table'; label: string; value: string }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs text-stone-500"><Icon name={icon} className="h-3.5 w-3.5" />{label}</dt>
      <dd className="font-medium text-stone-100">{value}</dd>
    </div>
  )
}
