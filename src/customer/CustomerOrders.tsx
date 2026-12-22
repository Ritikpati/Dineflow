import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import RateOrder from './RateOrder'
import { Badge, Empty, Icon, LiveDot, OrderTracker, PageHead, Skeletons, rise } from './ui'
import { fmtStamp, isActiveOrder, money, orderKind, payInfo, useOrders, type CustomerCtx } from './shared'

type Tab = 'active' | 'past' | 'all'

export default function CustomerOrders() {
  const { userId } = useOutletContext<CustomerCtx>()
  const { rows, error } = useOrders(userId)
  const [tab, setTab] = useState<Tab>('active')

  const counts = { active: rows?.filter(isActiveOrder).length ?? 0, past: rows?.filter(o => !isActiveOrder(o)).length ?? 0, all: rows?.length ?? 0 }
  const shown = rows?.filter(o => tab === 'all' || (tab === 'active') === isActiveOrder(o)) ?? []

  return (
    <div>
      <PageHead title="My Orders" sub="Track every dish from kitchen to table." right={<LiveDot label="Updating live" />} />

      <div className="cd-rise mb-5 inline-flex rounded-2xl border border-white/10 bg-white/5 p-1" role="tablist" style={rise(1)}>
        {(['active', 'past', 'all'] as const).map(t => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize ${tab === t ? 'bg-orange-500 text-stone-950' : 'text-stone-400 hover:text-amber-50'}`}>
            {t} <span className="opacity-70">({counts[t]})</span>
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mb-4 text-sm text-red-300">{error}</p>}
      {!rows ? <Skeletons count={3} height="h-56" /> : !shown.length ? (
        <Empty icon="orders" title={tab === 'active' ? 'No orders in progress' : 'No orders here yet'} text="When you order food, you can follow its progress right here." to="/menu" action="Order food" />
      ) : (
        <div className="space-y-5">
          {shown.map((o, i) => {
            const pay = payInfo(o)
            return (
              <article key={o.id} style={rise(Math.min(i, 5))} className="cd-rise cd-glass overflow-hidden">
                <header className="flex flex-wrap items-start justify-between gap-3 border-b border-white/5 p-5">
                  <div>
                    <p className="cd-serif text-lg font-bold">{o.order_reference}</p>
                    <p className="mt-0.5 flex items-center gap-2 text-sm text-stone-400"><Icon name="clock" className="h-4 w-4" />{fmtStamp(o.created_at)}</p>
                    <p className="mt-0.5 flex items-center gap-2 text-sm text-orange-300"><Icon name={o.restaurant_tables ? 'table' : 'pin'} className="h-4 w-4" />{orderKind(o)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2"><Badge tone={pay.tone}>{pay.label}</Badge><p className="text-xs text-stone-500">{o.payment_method === 'cod' ? 'Cash' : 'UPI'}</p></div>
                </header>

                <div className="p-5">
                  <p className="mb-4 text-xs uppercase tracking-widest text-stone-500">Order progress</p>
                  <OrderTracker status={o.order_status} />
                </div>

                <div className="border-t border-white/5 bg-black/20 p-5">
                  <ul className="space-y-1.5 text-sm">
                    {o.food_order_items.map((it, k) => (
                      <li key={k} className="flex justify-between gap-4"><span><span className="text-orange-300">{it.quantity}×</span> {it.food_name}</span><span className="text-stone-300">{money(it.total_price)}</span></li>
                    ))}
                  </ul>
                  <dl className="mt-4 space-y-1 border-t border-white/5 pt-3 text-sm">
                    <div className="flex justify-between text-stone-400"><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
                    <div className="flex justify-between text-stone-400"><dt>Tax</dt><dd>{money(o.tax_amount)}</dd></div>
                    <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd className="cd-serif text-xl text-orange-300">{money(o.total_amount)}</dd></div>
                  </dl>
                  {o.delivery_address && <p className="mt-3 text-sm text-stone-400"><span className="text-stone-500">Deliver to:</span> {o.delivery_address}</p>}
                </div>
                {o.order_status === 'served' && <RateOrder orderId={o.id} />}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
