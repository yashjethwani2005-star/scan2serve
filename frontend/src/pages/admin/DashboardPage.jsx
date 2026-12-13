import { useEffect, useState } from 'react'
import { adminApi, errorMessages } from '../../services/api.js'
import { formatINR } from '../../utils.js'
import { Errors, Page } from './ui.jsx'

const CARDS = [
  ['Total orders', 'total_orders'], ['Pending', 'pending_orders'], ['Completed (served)', 'completed_orders'],
  ['Menu items', 'menu_items'], ['Active tables', 'active_tables'], ["Today's orders", 'today_orders'],
  ["Today's revenue", 'today_revenue', true], ['Total revenue', 'total_revenue', true],
]

export default function DashboardPage() {
  const [s, setS] = useState(null)
  const [days, setDays] = useState([])
  const [errors, setErrors] = useState([])
  useEffect(() => {
    Promise.all([adminApi.summary(), adminApi.daily()]).then(([a, b]) => { setS(a); setDays(b) }).catch((e) => setErrors(errorMessages(e)))
  }, [])
  return (
    <Page title="Dashboard">
      <Errors list={errors} />
      {s && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CARDS.map(([label, key, money]) => (
              <div key={key} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
                <p className="text-xs text-ink/60">{label}</p>
                <p className="mt-1 text-2xl font-extrabold">{money ? formatINR(Number(s[key])) : s[key]}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink/60">Revenue is the total of all orders that are not cancelled, including orders not yet served. Payments are not recorded in this app.</p>
          <h2 className="mb-2 mt-6 font-bold">Daily summary (last 14 days with orders)</h2>
          {days.length === 0 ? <p className="text-sm text-ink/60">No orders yet.</p> : (
            <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-black/5">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-ink/60"><th className="p-3">Date</th><th className="p-3">Orders</th><th className="p-3 text-right">Revenue</th></tr></thead>
                <tbody>{days.map((d) => <tr key={d.day} className="border-t border-black/5"><td className="p-3">{d.day}</td><td className="p-3">{d.orders}</td><td className="p-3 text-right">{formatINR(Number(d.revenue))}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </>
      )}
    </Page>
  )
}
