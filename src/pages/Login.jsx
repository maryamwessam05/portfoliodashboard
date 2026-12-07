import { useState } from 'react'
import logo from '../assets/logo.svg'
import { supabase } from '../lib/supabase'
import '../styles/login.css'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message)
    setBusy(false)
  }

  return (
    <div className="login">
      <div className="login__brand">
        <img src={logo} alt="Maryam" width="260" height="102" />
      </div>
      <form className="login__card card" onSubmit={submit}>
        <p className="eyebrow">Dashboard</p>
        <h1 className="login__title">Welcome back</h1>
        <p className="login__sub">Sign in to manage your portfolio.</p>
        {error && <p className="err-line">{error}</p>}
        <label className="field">
          <span className="field__label">Email</span>
          <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span className="field__label">Password</span>
          <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button className="btn btn--red btn--block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}
