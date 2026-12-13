import { AnimatePresence, motion } from 'framer-motion'
import { X, Plus, Minus, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { useCustomer } from '../context/CustomerContext.jsx'
import { formatINR } from '../utils.js'
import { VegMark } from './FoodCard.jsx'

export function useTotals() {
  const { subtotal } = useCart()
  const { restaurant } = useCustomer()
  const tax = Math.round(subtotal * restaurant.taxPercent) / 100
  return { subtotal, tax, total: subtotal + tax, taxPercent: restaurant.taxPercent }
}

export function CartLines() {
  const { items, add, decrease, remove } = useCart()
  return (
    <ul className="divide-y divide-black/5">
      {items.map((i) => (
        <li key={i.id} className="flex items-center gap-3 py-3">
          <VegMark veg={i.veg} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{i.name}</p>
            <p className="text-xs text-ink/60">{formatINR(i.price)} each</p>
          </div>
          <div className="flex items-center gap-1 rounded-full bg-cream px-1">
            <button onClick={() => decrease(i.id)} aria-label={`Decrease ${i.name}`} className="grid h-8 w-8 place-items-center"><Minus size={14} /></button>
            <span className="w-5 text-center text-sm font-bold">{i.qty}</span>
            <button onClick={() => add(i)} aria-label={`Increase ${i.name}`} className="grid h-8 w-8 place-items-center"><Plus size={14} /></button>
          </div>
          <span className="w-16 text-right text-sm font-bold">{formatINR(i.price * i.qty)}</span>
          <button onClick={() => remove(i.id)} aria-label={`Remove ${i.name}`} className="text-ink/40 hover:text-red-600"><Trash2 size={16} /></button>
        </li>
      ))}
    </ul>
  )
}

export function TotalsBlock() {
  const { subtotal, tax, total, taxPercent } = useTotals()
  return (
    <dl className="space-y-1 text-sm">
      <div className="flex justify-between"><dt className="text-ink/60">Subtotal</dt><dd>{formatINR(subtotal)}</dd></div>
      <div className="flex justify-between"><dt className="text-ink/60">GST ({taxPercent}%, estimate)</dt><dd>{formatINR(tax)}</dd></div>
      <div className="flex justify-between border-t border-black/10 pt-2 text-base font-extrabold"><dt>Total</dt><dd>{formatINR(total)}</dd></div>
    </dl>
  )
}

export default function CartDrawer({ open, onClose }) {
  const { items } = useCart()
  const nav = useNavigate()
  const { slug, token } = useCustomer()
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-40 bg-ink/40" />
          <motion.aside role="dialog" aria-label="Your cart" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'tween', duration: 0.25 }} className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-black/5 p-4">
              <h2 className="text-lg font-extrabold">Your order</h2>
              <button onClick={onClose} aria-label="Close cart" className="grid h-10 w-10 place-items-center rounded-full hover:bg-cream"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-4">
              {items.length === 0 ? <p className="py-16 text-center text-sm text-ink/60">Your cart is empty. Add something from the menu.</p> : <CartLines />}
            </div>
            {items.length > 0 && (
              <div className="space-y-3 border-t border-black/5 p-4">
                <TotalsBlock />
                <button onClick={() => nav(`/r/${slug}/table/${token}/checkout`)} className="h-12 w-full rounded-full bg-brand font-bold text-white hover:bg-orange-600">Review and checkout</button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
