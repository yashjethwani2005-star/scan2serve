import { useCallback, useEffect, useState } from 'react'
import { Download, Printer, RefreshCw, Plus } from 'lucide-react'
import { tablesApi } from '../../services/api.js'

export default function TablesPage() {
  const [tables, setTables] = useState([])
  const [qr, setQr] = useState({})
  const [error, setError] = useState('')
  const [num, setNum] = useState('')
  const [printing, setPrinting] = useState([])

  const load = useCallback(async () => {
    try {
      const list = await tablesApi.list()
      setTables(list)
      const pairs = await Promise.all(list.map(async (t) => [t.id, await tablesApi.qr(t.id)]))
      setQr(Object.fromEntries(pairs))
    } catch { setError('Could not load tables.') }
  }, [])
  useEffect(() => { load() }, [load])

  const run = async (fn) => { setError(''); try { await fn() } catch (e) { setError(e.response?.data?.number?.[0] || e.response?.data?.detail || 'Something went wrong.') } }
  const add = (e) => { e.preventDefault(); run(async () => { await tablesApi.create(Number(num)); setNum(''); await load() }) }
  const toggle = (t) => run(async () => { const u = await tablesApi.update(t.id, { is_active: !t.is_active }); setTables((l) => l.map((x) => (x.id === u.id ? u : x))) })
  const regen = (t) => {
    if (!window.confirm(`Regenerate ${t.label}'s QR? The printed QR will stop working.`)) return
    run(async () => { await tablesApi.regenerate(t.id); setQr({ ...qr, [t.id]: await tablesApi.qr(t.id) }) })
  }
  const print = (list) => { setPrinting(list); setTimeout(() => window.print(), 150) }
  const sheet = (t) => ({ id: t.id, label: t.label, src: qr[t.id] })

  return (
    <>
      <main className="mx-auto max-w-5xl px-4 py-6 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold">Tables &amp; QR codes</h1>
          <button onClick={() => print(tables.filter((t) => t.is_active && qr[t.id]).map(sheet))} className="flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white"><Printer size={16} /> Print all active</button>
        </div>
        <form onSubmit={add} className="mt-4 flex gap-2">
          <input type="number" min="1" value={num} onChange={(e) => setNum(e.target.value)} placeholder="New table number" aria-label="New table number" className="h-11 w-48 rounded-full bg-white px-4 text-sm ring-1 ring-black/10" required />
          <button className="flex h-11 items-center gap-1 rounded-full bg-brand px-5 text-sm font-semibold text-white"><Plus size={16} /> Add table</button>
        </form>
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map((t) => (
            <section key={t.id} className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 ${t.is_active ? '' : 'opacity-70'}`}>
              <div className="flex items-center justify-between">
                <h2 className="font-bold">{t.label}</h2>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${t.is_active ? 'bg-green-100 text-ok' : 'bg-black/10'}`}>{t.is_active ? 'Active' : 'Inactive'}</span>
              </div>
              <div className="mx-auto mt-3 grid h-44 w-44 place-items-center">
                {qr[t.id] ? <img src={qr[t.id]} alt={`QR code for ${t.label}`} className="h-44 w-44" /> : <span className="text-xs text-ink/50">Loading QR…</span>}
              </div>
              {!t.is_active && <p className="mt-2 text-xs text-ink/60">Scans of this table are rejected while inactive.</p>}
              <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                <a href={qr[t.id]} download={`${t.label.replace(' ', '-')}-qr.png`} className="flex h-9 items-center gap-1 rounded-full bg-cream px-3"><Download size={14} /> PNG</a>
                <button onClick={() => qr[t.id] && print([sheet(t)])} className="flex h-9 items-center gap-1 rounded-full bg-cream px-3"><Printer size={14} /> Print</button>
                <button onClick={() => regen(t)} className="flex h-9 items-center gap-1 rounded-full bg-cream px-3"><RefreshCw size={14} /> Regenerate</button>
                <button onClick={() => toggle(t)} className="h-9 rounded-full bg-cream px-3">{t.is_active ? 'Deactivate' : 'Activate'}</button>
              </div>
            </section>
          ))}
        </div>
      </main>
      <div className="hidden print:grid print:grid-cols-2 print:gap-8 print:p-8">
        {printing.map((p) => (
          <div key={p.id} className="flex break-inside-avoid flex-col items-center rounded-2xl border border-black/20 p-6 text-center">
            <img src={p.src} alt="" className="h-56 w-56" />
            <p className="mt-2 text-2xl font-extrabold">{p.label}</p>
            <p className="text-sm">Scan to view the menu and order</p>
          </div>
        ))}
      </div>
    </>
  )
}
