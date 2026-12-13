import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useCart } from '../context/CartContext.jsx'
import { CartLines, TotalsBlock } from '../components/CartDrawer.jsx'
import { useCustomer } from '../context/CustomerContext.jsx'
import { createOrder, errorMessages } from '../services/api.js'

export default function CheckoutPage() {
  const { slug, token, table } = useCustomer()
  const { items, clear } = useCart()
  const nav = useNavigate()
  const [form, setForm] = useState({ name: '', phone: '', notes: '' })
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState([])
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const nameErr = touched && !form.name.trim()
  const phoneErr = touched && form.phone && !/^[+\d][\d\s-]{7,14}$/.test(form.phone)
  const back = `/r/${slug}/table/${token}`
  const field = 'mt-1 h-12 w-full rounded-xl bg-white px-4 text-sm ring-1 ring-black/10'

  const submit = async () => {
    setTouched(true)
    if (!form.name.trim() || (form.phone && !/^[+\d][\d\s-]{7,14}$/.test(form.phone))) return
    setBusy(true); setErrors([])
    try {
      // Only ids and quantities are sent. The server looks up prices and recomputes totals.
      const order = await createOrder({
        restaurant: slug, table_token: token, customer_name: form.name.trim(),
        phone: form.phone.trim(), instructions: form.notes.trim(),
        items: items.map((i) => ({ food_id: i.id, quantity: i.qty })),
      })
      clear()
      nav(`/order/${order.access_token}`, { replace: true, state: { menuPath: back } })
    } catch (err) {
      setErrors(errorMessages(err))
    } finally { setBusy(false) }
  }

  return (
    <div className="mx-auto min-h-screen max-w-xl px-4 py-5">
      <Link to={back} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand"><ArrowLeft size={16} /> Back to menu</Link>
      <h1 className="text-2xl font-extrabold">Review your order</h1>
      <p className="text-sm text-ink/60">{table.label}</p>

      {items.length === 0 ? (
        <p className="py-16 text-center text-sm text-ink/60">Your cart is empty. <Link to={back} className="font-semibold text-brand">Browse the menu</Link></p>
      ) : (
        <>
          <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5"><CartLines /><div className="mt-3"><TotalsBlock /></div></section>
          <section className="mt-4 space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <label className="block text-sm font-semibold">Your name
              <input value={form.name} onChange={set('name')} maxLength={80} className={field} autoComplete="name" />
              {nameErr && <span className="text-xs font-normal text-red-600">Enter a name so the kitchen can call you.</span>}
            </label>
            <label className="block text-sm font-semibold">Phone (optional)
              <input value={form.phone} onChange={set('phone')} inputMode="tel" className={field} autoComplete="tel" />
              {phoneErr && <span className="text-xs font-normal text-red-600">Enter a valid phone number or leave it empty.</span>}
            </label>
            <label className="block text-sm font-semibold">Special instructions (optional)
              <textarea value={form.notes} onChange={set('notes')} rows={3} maxLength={300} className="mt-1 w-full rounded-xl bg-white p-4 text-sm ring-1 ring-black/10" />
            </label>
          </section>
          {errors.length > 0 && (
            <div role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {errors.map((m) => <p key={m}>{m}</p>)}
            </div>
          )}
          <button onClick={submit} disabled={busy} className="mt-4 h-12 w-full rounded-full bg-brand font-bold text-white hover:bg-orange-600 disabled:opacity-50">{busy ? 'Placing order…' : 'Place order'}</button>
          <p className="mt-2 text-center text-xs text-ink/60">Final prices and tax are confirmed by the restaurant's server when you place the order.</p>
        </>
      )}
    </div>
  )
}
