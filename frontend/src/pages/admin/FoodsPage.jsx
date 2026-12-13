import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { adminApi, errorMessages } from '../../services/api.js'
import { formatINR } from '../../utils.js'
import { Errors, Page, btnBrand, btnDark, btnSoft, input } from './ui.jsx'

const EMPTY = { name: '', description: '', price: '', category: '', is_veg: true, is_available: true, is_featured: false }

function FoodForm({ initial, categories, onDone, onCancel }) {
  const [f, setF] = useState(initial)
  const [file, setFile] = useState(null)
  const [errors, setErrors] = useState([])
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErrors([])
    const fd = new FormData()
    ;['name', 'description', 'price', 'category'].forEach((k) => fd.append(k, f[k]))
    ;['is_veg', 'is_available', 'is_featured'].forEach((k) => fd.append(k, String(f[k])))
    if (file) fd.append('image', file)
    try { await adminApi.foods.save(initial.id, fd); onDone() } catch (err) { setErrors(errorMessages(err)); setBusy(false) }
  }
  const lbl = 'block text-sm font-semibold'
  return (
    <form onSubmit={submit} className="mb-5 space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
      <h2 className="font-bold">{initial.id ? 'Edit food item' : 'Add food item'}</h2>
      <Errors list={errors} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={lbl}>Name<input value={f.name} onChange={set('name')} maxLength={120} className={input} required /></label>
        <label className={lbl}>Price (₹)<input value={f.price} onChange={set('price')} type="number" min="0.01" step="0.01" className={input} required /></label>
        <label className={lbl}>Category
          <select value={f.category} onChange={set('category')} className={input} required>
            <option value="">Select…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className={lbl}>Photo (JPG or PNG)<input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} className="mt-1 block w-full text-sm" /></label>
      </div>
      <label className={lbl}>Description<input value={f.description} onChange={set('description')} maxLength={255} className={input} /></label>
      <div className="flex flex-wrap gap-4 text-sm">
        <label><input type="checkbox" checked={f.is_veg} onChange={set('is_veg')} /> Vegetarian</label>
        <label><input type="checkbox" checked={f.is_available} onChange={set('is_available')} /> Available</label>
        <label><input type="checkbox" checked={f.is_featured} onChange={set('is_featured')} /> Chef's pick</label>
      </div>
      <div className="flex gap-2">
        <button disabled={busy} className={btnBrand}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" onClick={onCancel} className={btnDark}>Cancel</button>
      </div>
    </form>
  )
}

export default function FoodsPage() {
  const [foods, setFoods] = useState([])
  const [cats, setCats] = useState([])
  const [editing, setEditing] = useState(null)
  const [errors, setErrors] = useState([])
  const load = useCallback(async () => {
    try { const [f, c] = await Promise.all([adminApi.foods.list(), adminApi.categories.list()]); setFoods(f); setCats(c) } catch (e) { setErrors(errorMessages(e)) }
  }, [])
  useEffect(() => { load() }, [load])

  const toggle = async (f) => { try { await adminApi.foods.patch(f.id, { is_available: !f.is_available }); load() } catch (e) { setErrors(errorMessages(e)) } }
  const remove = async (f) => {
    if (!window.confirm(`Delete "${f.name}"? Past orders keep its name and price.`)) return
    try { await adminApi.foods.remove(f.id); load() } catch (e) { setErrors(errorMessages(e)) }
  }
  const done = () => { setEditing(null); load() }

  return (
    <Page title="Food items" actions={<button onClick={() => setEditing({ ...EMPTY, category: cats[0]?.id ?? '' })} disabled={cats.length === 0} className={`${btnBrand} flex items-center gap-1`}><Plus size={16} /> Add item</button>}>
      <Errors list={errors} />
      {cats.length === 0 && <p className="mb-3 text-sm text-ink/60">Create a category first, then add food items.</p>}
      {editing && <FoodForm key={editing.id ?? 'new'} initial={editing} categories={cats} onDone={done} onCancel={() => setEditing(null)} />}
      <div className="grid gap-3 sm:grid-cols-2">
        {foods.map((f) => (
          <article key={f.id} className="flex gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
            <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-cream text-2xl">
              {f.image_display ? <img src={f.image_display} alt="" className="h-full w-full object-cover" /> : '🍽️'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{f.name}</p>
              <p className="text-xs text-ink/60">{f.category_name} · {f.is_veg ? 'Veg' : 'Non-veg'}</p>
              <p className="text-sm font-semibold">{formatINR(Number(f.price))}</p>
              <div className="mt-2 flex gap-2">
                <button onClick={() => toggle(f)} className={btnSoft}>{f.is_available ? 'Mark sold out' : 'Mark available'}</button>
                <button onClick={() => setEditing({ ...f, category: f.category })} aria-label={`Edit ${f.name}`} className={btnSoft}><Pencil size={14} /></button>
                <button onClick={() => remove(f)} aria-label={`Delete ${f.name}`} className={btnSoft}><Trash2 size={14} /></button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {foods.length === 0 && <p className="text-sm text-ink/60">No food items yet.</p>}
    </Page>
  )
}
