import { useState } from 'react'

export default function UpiPay({ amount, busy, onSubmit }: { amount: number; busy: boolean; onSubmit: (utr: string) => void }) {
  const [utr, setUtr] = useState('')
  const [missing, setMissing] = useState(false)
  if (missing) return <p className="text-orange-300">The payment QR is not available. Please contact the restaurant.</p>
  return (
    <div className="my-3 space-y-2 text-center">
      <p>Scan and pay <b>₹{amount.toFixed(2)}</b></p>
      <img src="/upi-qr.png" alt="UPI QR code" className="mx-auto w-52 rounded-lg bg-white p-2" onError={() => setMissing(true)} />
      <input className="field max-w-xs" inputMode="numeric" maxLength={12} placeholder="12-digit UPI reference (UTR)" aria-label="UPI reference number" value={utr} onChange={e => setUtr(e.target.value.replace(/\D/g, ''))} />
      <button className="btn block w-full" disabled={busy || utr.length !== 12} onClick={() => onSubmit(utr)}>I have paid, send for checking</button>
    </div>
  )
}
