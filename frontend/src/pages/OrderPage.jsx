import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Check } from 'lucide-react'
import { trackOrder } from '../services/api.js'
import { formatINR } from '../utils.js'

const STEPS = ['pending', 'confirmed', 'preparing', 'ready', 'served']
const COPY = {
  pending: ['Order sent', 'Waiting for the restaurant to confirm.'],
  confirmed: ['Confirmed', 'The kitchen has accepted your order.'],
  preparing: ['Being prepared', 'Your food is being made.'],
  ready: ['Ready', 'Your order is ready and coming to your table.'],
  served: ['Served', 'Enjoy your meal!'],
  cancelled: ['Cancelled', 'This order was cancelled. Please ask the staff if you have questions.'],
}
const POLL_MS = 5000
const FINAL = ['served', 'cancelled']

export default function OrderPage() {
  const { accessToken } = useParams()
  const menuPath = useLocation().state?.menuPath
  const [order, setOrder] = useState(null)
  const [state, setState] = useState('loading') // loading | ok | missing
  const [stale, setStale] = useState(false)
  const timer = useRef(null)

  useEffect(() => {
    let cancelled = false
    const tick = async () => {
      try {
        const o = await trackOrder(accessToken)
        if (cancelled) return
        setOrder(o); setState('ok'); setStale(false)
        if (!FINAL.includes(o.status)) timer.current = setTimeout(tick, POLL_MS)
      } catch (err) {
        if (cancelled) return
        if (err.response?.status === 404) return setState('missing')
        setStale(true)
        timer.current = setTimeout(tick, POLL_MS)
      }
    }
    tick()
    return () => { cancelled = true; clearTimeout(timer.current) }
  }, [accessToken])

  if (state === 'loading') return <p className="p-8 text-center text-sm text-ink/60">Loading your order…</p>
  if (state === 'missing') return <p className="p-8 text-center text-sm">We couldn't find this order. Check the link.</p>

  const [title, text] = COPY[order.status]
  const idx = STEPS.indexOf(order.status)
  return (
    <div className="mx-auto min-h-screen max-w-xl px-4 py-6">
      <p className="text-sm font-semibold text-brand">{order.table_label}</p>
      <h1 className="text-2xl font-extrabold">Order {order.order_number}</h1>
      <section aria-live="polite" className={`mt-4 rounded-2xl p-4 ${order.status === 'cancelled' ? 'bg-red-50' : 'bg-cream'}`}>
        <p className="text-lg font-extrabold">{title}</p>
        <p className="text-sm text-ink/70">{text}</p>
        {order.status !== 'cancelled' && (
          <ol className="mt-4 flex items-center">
            {STEPS.map((s, i) => (
              <li key={s} className="flex flex-1 items-center last:flex-none">
                <span title={s} className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${i <= idx ? 'bg-brand text-white' : 'bg-white text-ink/40 ring-1 ring-black/10'}`}>
                  {i < idx ? <Check size={14} /> : i + 1}
                </span>
                {i < STEPS.length - 1 && <span className={`mx-1 h-0.5 flex-1 ${i < idx ? 'bg-brand' : 'bg-black/10'}`} />}
              </li>
            ))}
          </ol>
        )}
        <p className="mt-3 text-xs text-ink/50">{FINAL.includes(order.status) ? 'This order is complete.' : stale ? 'Connection lost, retrying…' : 'Checks for updates every 5 seconds.'}</p>
      </section>
      <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <ul className="divide-y divide-black/5">
          {order.items.map((i) => (
            <li key={i.name} className="flex justify-between py-2 text-sm"><span>{i.quantity} × {i.name}</span><span>{formatINR(i.price * i.quantity)}</span></li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-black/10 pt-3 text-sm">
          <div className="flex justify-between"><dt className="text-ink/60">Subtotal</dt><dd>{formatINR(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-ink/60">Tax</dt><dd>{formatINR(order.tax)}</dd></div>
          <div className="flex justify-between text-base font-extrabold"><dt>Total</dt><dd>{formatINR(order.total)}</dd></div>
        </dl>
        {order.instructions && <p className="mt-3 text-xs text-ink/60">Note: {order.instructions}</p>}
      </section>
      {menuPath && <Link to={menuPath} className="mt-5 block text-center text-sm font-semibold text-brand">Order more</Link>}
    </div>
  )
}
