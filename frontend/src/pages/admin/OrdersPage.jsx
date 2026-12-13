import { useCallback, useEffect, useState } from 'react'
import { adminApi, errorMessages } from '../../services/api.js'
import { formatINR } from '../../utils.js'
import { Errors, Page, btnBrand, btnSoft, input } from './ui.jsx'

const NEXT = { pending: ['confirmed', 'cancelled'], confirmed: ['preparing', 'cancelled'], preparing: ['ready', 'cancelled'], ready: ['served'], served: [], cancelled: [] }
const TONE = { pending: 'bg-yellow-100', confirmed: 'bg-blue-100', preparing: 'bg-orange-100', ready: 'bg-green-100', served: 'bg-black/10', cancelled: 'bg-red-100' }

export default function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const [applied, setApplied] = useState('')
  const [open, setOpen] = useState(null)
  const [errors, setErrors] = useState([])

  const load = useCallback(async () => {
    try { setOrders(await adminApi.orders.list({ status: status || undefined, q: applied || undefined })); setErrors([]) } catch (e) { setErrors(errorMessages(e)) }
  }, [status, applied])
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t) }, [load])

  const change = async (o, s) => {
    if (s === 'cancelled' && !window.confirm(`Cancel order ${o.order_number}?`)) return
    try { const u = await adminApi.orders.setStatus(o.id, s); setOrders((l) => l.map((x) => (x.id === u.id ? u : x))) } catch (e) { setErrors(errorMessages(e)) }
  }

  return (
    <Page title="Orders">
      <form onSubmit={(e) => { e.preventDefault(); setApplied(q.trim()) }} className="mb-4 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order no. or customer" aria-label="Search orders" className={`${input} max-w-xs`} />
        <button className={btnBrand}>Search</button>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" className={`${input} w-44`}>
          <option value="">All statuses</option>
          {Object.keys(NEXT).map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
        </select>
      </form>
      <Errors list={errors} />
      <p className="mb-2 text-xs text-ink/50">Refreshes every 10 seconds. Shows the latest 200 matching orders.</p>
      <ul className="space-y-2">
        {orders.map((o) => (
          <li key={o.id} className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
            <button onClick={() => setOpen(open === o.id ? null : o.id)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 text-left" aria-expanded={open === o.id}>
              <span className="font-bold">{o.order_number}</span>
              <span className="text-sm">{o.table_label}</span>
              <span className="text-sm text-ink/70">{o.customer_name}</span>
              <span className="ml-auto text-sm font-semibold">{formatINR(Number(o.total))}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TONE[o.status]}`}>{o.status}</span>
            </button>
            {open === o.id && (
              <div className="mt-3 border-t border-black/5 pt-3 text-sm">
                <p className="text-xs text-ink/60">{new Date(o.created_at).toLocaleString()}{o.phone ? ` · ${o.phone}` : ''}</p>
                <ul className="my-2">{o.items.map((i) => <li key={i.name} className="flex justify-between"><span>{i.quantity} × {i.name}</span><span>{formatINR(Number(i.price) * i.quantity)}</span></li>)}</ul>
                <p className="text-xs text-ink/60">Subtotal {formatINR(Number(o.subtotal))} · Tax {formatINR(Number(o.tax))}</p>
                {o.instructions && <p className="mt-1 text-xs">Note: {o.instructions}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {NEXT[o.status].map((s) => <button key={s} onClick={() => change(o, s)} className={s === 'cancelled' ? `${btnSoft} text-red-600` : btnSoft}>{s === 'cancelled' ? 'Cancel order' : `Mark ${s}`}</button>)}
                  {NEXT[o.status].length === 0 && <span className="text-xs text-ink/50">No further changes.</span>}
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      {orders.length === 0 && <p className="text-sm text-ink/60">No orders match.</p>}
    </Page>
  )
}
