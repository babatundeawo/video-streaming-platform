import { useEffect, useState } from 'react'
import { friendlyError, useApp } from '../app-context.js'
import { Button, Field } from '../components/ui.jsx'
import { go } from '../lib/router.js'

export default function Auth({ next }) {
  const { api, user, notify } = useApp()
  const [mode, setMode] = useState(api.live ? 'in' : 'up')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const safeNext = next.startsWith('/') && !next.startsWith('/signin') ? next : '/'

  useEffect(() => {
    if (user) go(safeNext)
  }, [user, safeNext])

  const run = async (action) => {
    setError('')
    setBusy(true)
    try {
      await action()
    } catch (e) {
      setError(friendlyError(e))
    }
    setBusy(false)
  }

  const submit = (e) => {
    e.preventDefault()
    if (mode === 'up' && !form.name.trim()) return setError('Enter a display name.')
    if (mode === 'reset') {
      return run(async () => {
        await api.resetPassword(form.email)
        notify('If that email has an account, a reset link is on its way.')
        setMode('in')
      })
    }
    if (mode === 'up' && api.live && form.password.length < 8) return setError('Use a password of at least 8 characters.')
    return run(() => (mode === 'up' ? api.signUp(form) : api.signIn(form)))
  }

  const titles = { in: 'Welcome back', up: 'Create your account', reset: 'Reset your password' }

  return (
    <div className="narrow">
      <h1>{api.live ? titles[mode] : 'Pick a name'}</h1>
      {!api.live && <p className="hint">Preview mode has no passwords. This name is saved only on this device.</p>}
      <form onSubmit={submit}>
        {mode === 'up' && <Field label="Display name" value={form.name} onChange={set('name')} autoComplete="nickname" required maxLength={40} />}
        {api.live && <Field label="Email" type="email" value={form.email} onChange={set('email')} autoComplete="email" required />}
        {api.live && mode !== 'reset' && (
          <Field label="Password" type="password" value={form.password} onChange={set('password')} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} required hint={mode === 'up' ? 'At least 8 characters.' : undefined} />
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <Button type="submit" busy={busy}>{!api.live ? 'Continue' : { in: 'Sign in', up: 'Create account', reset: 'Send reset link' }[mode]}</Button>
      </form>
      {api.live && (
        <>
          <Button variant="secondary" onClick={() => run(() => api.signInGoogle())} disabled={busy}>Continue with Google</Button>
          <p className="row">
            <Button variant="ghost" onClick={() => { setError(''); setMode(mode === 'in' ? 'up' : 'in') }}>{mode === 'in' ? 'Create an account' : 'I have an account'}</Button>
            {mode === 'in' && <Button variant="ghost" onClick={() => { setError(''); setMode('reset') }}>Forgot password?</Button>}
          </p>
        </>
      )}
    </div>
  )
}
