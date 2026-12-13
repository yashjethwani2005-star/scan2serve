import { useState } from 'react'
import { Plus, Minus } from 'lucide-react'
import { motion } from 'framer-motion'
import { useCart } from '../context/CartContext.jsx'
import { formatINR } from '../utils.js'

export function VegMark({ veg }) {
  const c = veg ? 'border-ok' : 'border-red-600'
  const d = veg ? 'bg-ok' : 'bg-red-600'
  return (
    <span aria-label={veg ? 'Vegetarian' : 'Non-vegetarian'} className={`inline-flex h-4 w-4 items-center justify-center rounded-sm border-2 bg-white ${c}`}>
      <span className={`h-2 w-2 rounded-full ${d}`} />
    </span>
  )
}

export default function FoodCard({ food }) {
  const { items, add, decrease } = useCart()
  const [broken, setBroken] = useState(false)
  const inCart = items.find((i) => i.id === food.id)

  return (
    <motion.article
      layout
      whileHover={{ y: -3 }}
      className={`flex gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5 sm:flex-col ${food.available ? '' : 'opacity-70'}`}
    >
      <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-cream sm:h-44 sm:w-full">
        {broken || !food.image ? (
          <div className="flex h-full w-full items-center justify-center text-3xl" aria-hidden="true">🍽️</div>
        ) : (
          <img src={food.image} alt={food.name} loading="lazy" onError={() => setBroken(true)} className="h-full w-full object-cover transition-transform duration-300 hover:scale-105" />
        )}
        {!food.available && (
          <span className="absolute inset-0 flex items-center justify-center bg-ink/60 text-xs font-semibold text-white">Sold out</span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start gap-2">
          <VegMark veg={food.veg} />
          <h3 className="text-sm font-bold leading-tight sm:text-base">{food.name}</h3>
        </div>
        <p className="mt-1 line-clamp-2 text-xs text-ink/60 sm:text-sm">{food.description}</p>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="font-bold">{formatINR(food.price)}</span>
          {!food.available ? (
            <span className="text-xs font-medium text-ink/50">Unavailable</span>
          ) : inCart ? (
            <div className="flex items-center gap-2 rounded-full bg-brand px-1 py-1 text-white">
              <button onClick={() => decrease(food.id)} aria-label={`Remove one ${food.name}`} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/20"><Minus size={16} /></button>
              <span className="w-4 text-center text-sm font-bold">{inCart.qty}</span>
              <button onClick={() => add(food)} aria-label={`Add one more ${food.name}`} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/20"><Plus size={16} /></button>
            </div>
          ) : (
            <button onClick={() => add(food)} className="flex h-10 items-center gap-1 rounded-full bg-brand px-4 text-sm font-semibold text-white transition hover:bg-orange-600 active:scale-95">
              <Plus size={16} /> Add
            </button>
          )}
        </div>
      </div>
    </motion.article>
  )
}
