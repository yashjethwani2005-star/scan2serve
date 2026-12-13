import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function LoginPage() {
  const { user, login } = useAuth()
  const [f, setF] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/kitchen'} replace />

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await login(f.username.trim(), f.password)
    } catch (err) {
      const code = err.response?.status
      setError(code === 401 ? 'Incorrect username or password.' : code === 429 ? 'Too many attempts. Please wait a minute and try again.' : "Can't reach the server. Try again.")
    } finally { setBusy(false) }
  }
  const field = 'mt-1 h-12 w-full rounded-xl bg-white px-4 text-sm ring-1 ring-black/10'
  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="text-2xl font-extrabold">Staff login</h1>
      <p className="mb-5 text-sm text-ink/60">Scan2Serve restaurant admin and kitchen.</p>
      <form onSubmit={submit} className="space-y-3">
        <label className="block text-sm font-semibold">Username<input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} className={field} autoComplete="username" required /></label>
        <label className="block text-sm font-semibold">Password<input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} className={field} autoComplete="current-password" required /></label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button disabled={busy} className="h-12 w-full rounded-full bg-brand font-bold text-white disabled:opacity-50">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  )
}
