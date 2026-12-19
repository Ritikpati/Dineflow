import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { remember, supabase } from '../services/supabase'
import Logo from '../components/Logo'

const rules: [string, RegExp][] = [['8+ characters', /.{8,}/], ['Uppercase letter', /[A-Z]/], ['Lowercase letter', /[a-z]/], ['Number', /\d/], ['Special character', /[^A-Za-z0-9]/]]
const strong = (p: string) => rules.every(([, r]) => r.test(p))

function Shell({ title, accent, sub, children }: { title: string; accent: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-stone-950 bg-cover bg-center p-4" style={{ backgroundImage: "linear-gradient(#0c0a0999,#0c0a09dd), url('/hero.jpg')" }}>
      <header className="flex items-center justify-between">
        <Link to="/"><Logo /></Link>
        <Link to="/">← Back to Home</Link>
      </header>
      <div className="mx-auto mt-8 max-w-md rounded-3xl border border-orange-400/40 bg-stone-900/80 p-6 shadow-2xl backdrop-blur">
        <h1 className="text-center font-serif">{title} <span className="text-orange-400">{accent}</span></h1>
        <p className="mb-5 text-center">{sub}</p>
        {children}
      </div>
    </div>
  )
}

function Google() {
  const [msg, setMsg] = useState('')
  async function start() {
    remember(true)
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}/customer/dashboard` } })
    if (error) setMsg(error.message)
  }
  return (
    <>
      <p className="text-center text-stone-400">or</p>
      <button type="button" onClick={start} className="w-full cursor-pointer rounded-lg border border-orange-400 p-2">Continue with Google</button>
      <p role="alert">{msg}</p>
    </>
  )
}

function Password({ value, set, check, label = 'Password' }: { value: string; set: (v: string) => void; check?: boolean; label?: string }) {
  const [show, setShow] = useState(false)
  return (
    <div>
      <input className="field" type={show ? 'text' : 'password'} placeholder={label} aria-label={label} required value={value} onChange={e => set(e.target.value)} />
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
    const { data, error } = await supabase.auth.signUp({ email: f.email, password, options: { data: { full_name: f.name, phone: f.phone }, emailRedirectTo: `${location.origin}/customer/dashboard` } })
    setBusy(false)
    if (error) setMsg(error.message)
    else if (data.user && !data.user.identities?.length) setMsg('This email is already registered.')
    else if (!data.session) setMsg('Check your email to confirm your account.')
  }
  const input = (k: keyof typeof f, label: string, type = 'text') => <input className="field" type={type} placeholder={label} required value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} />
  return (
    <Shell title="Create" accent="Account" sub="Join DineFlow for a great dining experience">
    <form onSubmit={submit} className="space-y-3">
      
      {input('name', 'Full name')}{input('email', 'Email', 'email')}{input('phone', 'Phone number', 'tel')}
      <Password value={password} set={setPassword} check />
      <Password label="Confirm password" value={f.confirm} set={v => setF({ ...f, confirm: v })} />
      <p role="alert" className="text-orange-300">{msg}</p>
      <button className="btn w-full" disabled={busy}>Register now</button>
      <Google />
      <p className="text-center">Already have an account? <Link className="text-orange-400" to="/login">Login here</Link></p>
    </form>
    </Shell>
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
    <Shell title="Welcome" accent="Back!" sub="Sign in to your DineFlow account">
    <form onSubmit={submit} className="space-y-3">
      
      <input className="field" type="email" placeholder="Email" required value={email} onChange={e => setEmail(e.target.value)} />
      <Password value={password} set={setPassword} />
      <label className="block"><input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} /> Remember me</label>
      <p role="alert" className="text-orange-300">{msg}</p>
      <button className="btn w-full">Login</button>
      <button type="button" className="block w-full text-right text-orange-400 underline" onClick={forgot}>Forgot password</button>
      <Google />
      <p className="text-center">Don't have an account? <Link className="text-orange-400" to="/register">Register here</Link></p>
    </form>
    </Shell>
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
    <Shell title="New" accent="Password" sub="Choose a strong password">
    <form onSubmit={submit} className="space-y-3">
      
      <Password value={password} set={setPassword} check />
      <p role="alert">{msg}</p>
      <button className="btn">Save password</button>
    </form>
    </Shell>
  )
}
