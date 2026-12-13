import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import { adminApi, errorMessages } from '../../services/api.js'
import { Errors } from '../admin/ui.jsx'

const TABS = [['new', 'New', ['pending']], ['progress', 'In progress', ['confirmed', 'preparing']], ['ready', 'Ready', ['ready']], ['done', 'Completed', ['served']]]
const ACTION = { pending: ['confirmed', 'Accept order'], confirmed: ['preparing', 'Start preparing'], preparing: ['ready', 'Mark ready'] }
const TONE = { pending: 'bg-yellow-100', confirmed: 'bg-blue-100', preparing: 'bg-orange-100', ready: 'bg-green-100', served: 'bg-black/10' }

const minutes = (iso) => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
const ago = (m) => (m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ${m % 60} min ago`)

export default function KitchenPage() {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [tab, setTab] = useState('new')
  const [errors, setErrors] = useState([])
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    try {
      const [active, served] = await Promise.all([
        adminApi.orders.list({ status: 'pending,confirmed,preparing,ready' }),
        adminApi.orders.list({ status: 'served' }),
      ])
      setOrders([...active, ...served.slice(0, 20)]); setErrors([])
    } catch (e) { setErrors(errorMessages(e)) }
  }, [])
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t) }, [load])

  const newCount = orders.filter((o) => o.status === 'pending').length
  useEffect(() => { document.title = newCount ? `(${newCount}) Kitchen` : 'Kitchen'; return () => { document.title = 'Scan2Serve' } }, [newCount])

  const move = async (o, status) => {
    setBusyId(o.id)
    try { await adminApi.orders.setStatus(o.id, status); await load() } catch (e) { setErrors(errorMessages(e)) } finally { setBusyId(null) }
  }

  const statuses = TABS.find(([k]) => k === tab)[2]
  const shown = orders.filter((o) => statuses.includes(o.status))
    .sort((a, b) => (tab === 'done' ? new Date(b.created_at) - new Date(a.created_at) : new Date(a.created_at) - new Date(b.created_at)))

  return (
    <main className="mx-auto max-w-5xl px-4 py-5">
      <h1 className="text-2xl font-extrabold">Kitchen</h1>
      <div role="tablist" className="no-scrollbar my-3 flex gap-2 overflow-x-auto">
        {TABS.map(([key, label, sts]) => {
          const n = orders.filter((o) => sts.includes(o.status)).length
          return <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold ${tab === key ? 'bg-brand text-white' : 'bg-white ring-1 ring-black/10'}`}>{label} ({n})</button>
        })}
      </div>
      <Errors list={errors} />
      <p className="mb-3 text-xs text-ink/50">Refreshes every 5 seconds. Completed shows the 20 most recent served orders.</p>
      {shown.length === 0 && <p className="py-16 text-center text-sm text-ink/60">No orders here right now.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((o) => {
          const m = minutes(o.created_at)
          const act = ACTION[o.status]
          return (
            <article key={o.id} className={`flex flex-col rounded-2xl bg-white p-4 shadow-sm ${o.status === 'pending' ? 'ring-2 ring-brand' : 'ring-1 ring-black/5'}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-lg font-extrabold">{o.order_number}</p>
                  <p className="text-sm font-semibold text-brand">{o.table_label} · {o.customer_name}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[o.status]}`}>{o.status}</span>
              </div>
              <p className={`mt-1 text-xs ${m >= 15 && o.status !== 'served' ? 'font-semibold text-red-600' : 'text-ink/60'}`}>
                {new Date(o.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {ago(m)}
              </p>
              <ul className="my-3 flex-1 space-y-1 border-y border-black/5 py-3 text-sm">
                {o.items.map((i) => <li key={i.name} className="flex gap-2"><span className="w-8 font-extrabold">{i.quantity}×</span><span>{i.name}</span></li>)}
              </ul>
              {o.instructions && <p className="mb-3 rounded-lg bg-yellow-50 p-2 text-sm"><strong>Note:</strong> {o.instructions}</p>}
              {act && <button disabled={busyId === o.id} onClick={() => move(o, act[0])} className="h-12 rounded-full bg-brand font-bold text-white disabled:opacity-50">{act[1]}</button>}
              {o.status === 'ready' && (user.role === 'admin'
                ? <button disabled={busyId === o.id} onClick={() => move(o, 'served')} className="h-12 rounded-full bg-ink font-bold text-white disabled:opacity-50">Mark served</button>
                : <p className="text-center text-sm text-ink/60">Waiting to be served</p>)}
            </article>
          )
        })}
      </div>
    </main>
  )
}
