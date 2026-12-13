import { useCallback, useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { adminApi, errorMessages } from '../../services/api.js'
import { Errors, Page, btnBrand, btnSoft, input } from './ui.jsx'

export default function CategoriesPage() {
  const [list, setList] = useState([])
  const [names, setNames] = useState({})
  const [name, setName] = useState('')
  const [errors, setErrors] = useState([])
  const load = useCallback(() => adminApi.categories.list().then(setList).catch((e) => setErrors(errorMessages(e))), [])
  useEffect(() => { load() }, [load])
  const run = async (fn) => { setErrors([]); try { await fn(); await load() } catch (e) { setErrors(errorMessages(e)) } }

  const add = (e) => { e.preventDefault(); run(async () => { await adminApi.categories.create({ name: name.trim(), sort_order: list.length }); setName('') }) }
  const rename = (c) => run(async () => { await adminApi.categories.update(c.id, { name: (names[c.id] ?? c.name).trim() }); setNames({ ...names, [c.id]: undefined }) })
  const remove = (c) => window.confirm(`Delete "${c.name}"?`) && run(() => adminApi.categories.remove(c.id))
  const move = (i, dir) => run(async () => {
    const arr = [...list]; const j = i + dir
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
    await Promise.all(arr.map((c, idx) => (c.sort_order !== idx ? adminApi.categories.update(c.id, { sort_order: idx }) : null)))
  })

  return (
    <Page title="Categories">
      <Errors list={errors} />
      <form onSubmit={add} className="mb-4 flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name" aria-label="New category name" maxLength={80} className={`${input} max-w-xs`} required />
        <button className={`${btnBrand} flex items-center gap-1`}><Plus size={16} /> Add</button>
      </form>
      <ul className="space-y-2">
        {list.map((c, i) => (
          <li key={c.id} className="flex items-center gap-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
            <input value={names[c.id] ?? c.name} onChange={(e) => setNames({ ...names, [c.id]: e.target.value })} aria-label={`Rename ${c.name}`} maxLength={80} className={`${input} flex-1`} />
            <button onClick={() => rename(c)} disabled={(names[c.id] ?? c.name).trim() === c.name} className={`${btnSoft} disabled:opacity-40`}>Save</button>
            <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className={`${btnSoft} disabled:opacity-30`}><ArrowUp size={14} /></button>
            <button onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Move down" className={`${btnSoft} disabled:opacity-30`}><ArrowDown size={14} /></button>
            <button onClick={() => remove(c)} aria-label={`Delete ${c.name}`} className="grid h-9 w-9 place-items-center rounded-full text-ink/50 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="text-sm text-ink/60">No categories yet.</p>}
    </Page>
  )
}
