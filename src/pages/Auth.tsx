import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { remember, supabase } from '../services/supabase'

const rules: [string, RegExp][] = [['8+ characters', /.{8,}/], ['Uppercase letter', /[A-Z]/], ['Lowercase letter', /[a-z]/], ['Number', /\d/], ['Special character', /[^A-Za-z0-9]/]]
const strong = (p: string) => rules.every(([, r]) => r.test(p))

function Password({ value, set, check }: { value: string; set: (v: string) => void; check?: boolean }) {
  const [show, setShow] = useState(false)
  return (
    <div>
      <input className="field" type={show ? 'text' : 'password'} placeholder="Password" required value={value} onChange={e => set(e.target.value)} />
      <button type="button" className="text-sm underline" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'} password</button>
      {check && <>
        <progress className="block w-full" max={5} value={rules.filter(([, r]) => r.test(value)).length} aria-label="Password strength" />
        {rules.map(([n, r]) => <p key={n} className={r.test(value) ? 'text-sm text-green-400' : 'text-sm text-stone-400'}>{r.test(value) ? '✓' : '○'} {n}</p>)}
      </>}
    </div>
  )
}

export function Register() {
  const [f, setF] = useState({ name: '', email: '', phone: '', confirm: '' })
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!strong(password)) return setMsg('Password does not meet all the rules.')
    if (password !== f.confirm) return setMsg('Passwords do not match.')
    if (!/^[6-9]\d{9}$/.test(f.phone)) return setMsg('Enter a 10-digit mobile number.')
    setBusy(true)
    const { data, error } = await supabase.auth.signUp({ email: f.email, password, options: { data: { full_name: f.name, phone: f.phone }, emailRedirectTo: location.origin } })
    setBusy(false)
    if (error) setMsg(error.message)
    else if (data.user && !data.user.identities?.length) setMsg('This email is already registered.')
    else if (!data.session) setMsg('Check your email to confirm your account.')
  }
  const input = (k: keyof typeof f, label: string, type = 'text') => <input className="field" type={type} placeholder={label} required value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} />
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-3">
      <h1>Create account</h1>
      {input('name', 'Full name')}{input('email', 'Email', 'email')}{input('phone', 'Phone number', 'tel')}
      <Password value={password} set={setPassword} check />
      {input('confirm', 'Confirm password', 'password')}
      <p role="alert" className="text-orange-300">{msg}</p>
      <button className="btn" disabled={busy}>Register</button>
    </form>
  )
}

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [keep, setKeep] = useState(true)
  const [msg, setMsg] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    remember(keep)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setMsg(error.message)
  }
  async function forgot() {
    if (!email) return setMsg('Type your email first.')
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset` })
    setMsg(error ? error.message : 'If that account exists, a reset link has been sent.')
  }
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-3">
      <h1>Login</h1>
      <input className="field" type="email" placeholder="Email" required value={email} onChange={e => setEmail(e.target.value)} />
      <Password value={password} set={setPassword} />
      <label className="block"><input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} /> Remember me</label>
      <p role="alert" className="text-orange-300">{msg}</p>
      <button className="btn">Login</button>
      <button type="button" className="ml-4 underline" onClick={forgot}>Forgot password</button>
      <p><Link className="underline" to="/register">Create an account</Link></p>
    </form>
  )
}

export function Reset() {
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!strong(password)) return setMsg('Password does not meet all the rules.')
    const { error } = await supabase.auth.updateUser({ password })
    setMsg(error ? error.message : 'Password changed.')
  }
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-3">
      <h1>New password</h1>
      <Password value={password} set={setPassword} check />
      <p role="alert">{msg}</p>
      <button className="btn">Save password</button>
    </form>
  )
}
