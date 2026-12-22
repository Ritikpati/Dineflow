import { useEffect, useState } from 'react'
import { supabase } from '../services/supabase'

export default function Coupon({ off, setOff, refresh }: { off: number; setOff: (n: number) => void; refresh: unknown }) {
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  useEffect(() => { supabase.rpc('claim_coupon').then(({ data }) => setOff(Number(data) || 0)) }, [refresh])
  async function apply() {
    const { data, error } = await supabase.rpc('claim_coupon', { p_code: code })
    setMsg(error ? error.message : '')
    if (!error) setOff(Number(data))
  }
  if (off) return <p role="status" className="card my-3 border-green-500 text-green-300">🎉 {off}% off will apply to your next order.</p>
  return (
    <div className="my-3 flex max-w-md flex-wrap gap-2">
      <input className="field min-w-0 flex-1" placeholder="Coupon code (try SAVE20)" aria-label="Coupon code" value={code} onChange={e => setCode(e.target.value)} />
      <button type="button" className="btn" disabled={!code.trim()} onClick={apply}>Apply</button>
      <p role="alert" className="w-full text-red-300">{msg}</p>
    </div>
  )
}
