import { useState, type FormEvent } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { supabase } from '../services/supabase'
import { Icon, PageHead, rise } from './ui'
import { IST, type CustomerCtx } from './shared'

export default function CustomerProfile() {
  const { userId, profile, refreshProfile } = useOutletContext<CustomerCtx>()
  const go = useNavigate()
  const [name, setName] = useState(profile.full_name)
  const [phone, setPhone] = useState(profile.phone ?? '')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pwMsg, setPwMsg] = useState('')

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setMsg({ ok: false, text: 'Please enter your name.' })
    if (phone && !/^[6-9]\d{9}$/.test(phone)) return setMsg({ ok: false, text: 'Enter a 10-digit mobile number.' })
    setBusy(true)
    // Only full_name and phone are writable by customers (column grant + RLS "id = auth.uid()").
    const { error } = await supabase.from('profiles').update({ full_name: name.trim(), phone: phone || null }).eq('id', userId)
    setBusy(false)
    if (error) return setMsg({ ok: false, text: error.message })
    await refreshProfile()
    setMsg({ ok: true, text: 'Profile updated.' })
  }

  async function sendReset() {
    const { error } = await supabase.auth.resetPasswordForEmail(profile.email, { redirectTo: `${location.origin}/reset` })
    setPwMsg(error ? error.message : `A password reset link has been sent to ${profile.email}.`)
  }

  const initials = (name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('') || '?').toUpperCase()
  const since = new Date(profile.created_at).toLocaleDateString('en-IN', { timeZone: IST, month: 'long', year: 'numeric' })

  return (
    <div>
      <PageHead title="Profile" sub="Manage your personal details." />
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="cd-rise cd-glass flex flex-col items-center p-6 text-center lg:col-span-1" style={rise(1)}>
          <span className="cd-serif flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-300 text-4xl font-bold text-stone-950 shadow-xl shadow-orange-500/20">{initials}</span>
          <p className="cd-serif mt-4 text-2xl font-bold">{profile.full_name || 'Guest'}</p>
          <p className="break-all text-sm text-stone-400">{profile.email}</p>
          <p className="mt-3 rounded-full bg-white/5 px-3 py-1 text-xs text-stone-400">Member since {since}</p>
        </section>

        <div className="space-y-5 lg:col-span-2">
          <form onSubmit={save} className="cd-rise cd-glass space-y-4 p-6" style={rise(2)}>
            <h2 className="cd-h2">Personal details</h2>
            <label className="block text-sm text-stone-400">Full name
              <input className="cd-field mt-1" value={name} onChange={e => setName(e.target.value)} autoComplete="name" required />
            </label>
            <label className="block text-sm text-stone-400">Email
              <input className="cd-field mt-1" value={profile.email} readOnly aria-readonly="true" />
            </label>
            <label className="block text-sm text-stone-400">Mobile number
              <input className="cd-field mt-1" value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} inputMode="numeric" autoComplete="tel" placeholder="10-digit number" />
            </label>
            {msg && <p role="status" className={`text-sm ${msg.ok ? 'text-emerald-300' : 'text-red-300'}`}>{msg.text}</p>}
            <button className="cd-btn" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
          </form>

          <section className="cd-rise cd-glass space-y-3 p-6" style={rise(3)}>
            <h2 className="cd-h2">Security</h2>
            <p className="text-sm text-stone-400">Change your password with a secure link sent to your email.</p>
            {pwMsg && <p role="status" className="text-sm text-sky-300">{pwMsg}</p>}
            <div className="flex flex-wrap gap-3">
              <button className="cd-btn-ghost" onClick={sendReset}>Email me a reset link</button>
              <button className="cd-btn-ghost cd-btn-danger" onClick={async () => { await supabase.auth.signOut(); go('/') }}><Icon name="logout" className="h-4 w-4" />Logout</button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
