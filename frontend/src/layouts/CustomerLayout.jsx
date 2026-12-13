import { useEffect, useState } from 'react'
import { Outlet, useParams } from 'react-router-dom'
import { loadCustomerData } from '../services/api.js'
import { CustomerContext } from '../context/CustomerContext.jsx'

function Message({ title, text, onRetry }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center px-6 text-center">
      <h1 className="text-xl font-extrabold">{title}</h1>
      <p className="mt-2 text-sm text-ink/60">{text}</p>
      {onRetry && <button onClick={onRetry} className="mt-5 h-11 rounded-full bg-brand px-6 font-semibold text-white">Try again</button>}
    </div>
  )
}

export default function CustomerLayout() {
  const { slug, token } = useParams()
  const [state, setState] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    loadCustomerData(slug, token)
      .then((data) => !cancelled && setState({ status: 'ready', data }))
      .catch((err) => {
        if (cancelled) return
        const notFound = err.response && err.response.status === 404
        setState({ status: notFound ? 'invalid' : 'error' })
      })
    return () => { cancelled = true }
  }, [slug, token, attempt])

  if (state.status === 'loading') return <Message title="Loading menu" text="One moment." />
  if (state.status === 'invalid') return <Message title="This QR code isn't valid" text="Please scan the QR code on your table again, or ask a staff member for help." />
  if (state.status === 'error') return <Message title="Can't reach the restaurant" text="Check your connection and try again." onRetry={() => setAttempt((a) => a + 1)} />

  return (
    <CustomerContext.Provider value={{ ...state.data, slug, token }}>
      <Outlet />
    </CustomerContext.Provider>
  )
}
