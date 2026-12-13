import { VegMark } from './FoodCard.jsx'
import { formatINR } from '../utils.js'
import { useCart } from '../context/CartContext.jsx'

export default function Hero({ restaurant, tableLabel, featured }) {
  const { add } = useCart()
  return (
    <section className="mx-auto max-w-5xl px-4 pt-5">
      <div className="rounded-3xl bg-cream p-6 sm:p-10">
        <p className="text-sm font-semibold text-brand">You're seated at {tableLabel}</p>
        <h2 className="mt-1 max-w-xl text-3xl font-extrabold leading-tight sm:text-4xl">Order from your table. We'll bring it over.</h2>
        <p className="mt-3 max-w-lg text-sm text-ink/70">Welcome to {restaurant.name}. Browse the menu, add what you like, and send your order straight to the kitchen. No app needed.</p>
      </div>
      {featured.length > 0 && (
        <div className="mt-5">
          <h3 className="mb-2 text-lg font-bold">Chef's picks</h3>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
            {featured.map((f) => (
              <div key={f.id} className="flex w-60 shrink-0 items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5"><VegMark veg={f.veg} /><span className="truncate text-sm font-bold">{f.name}</span></div>
                  <p className="mt-1 text-sm font-semibold">{formatINR(f.price)}</p>
                </div>
                <button onClick={() => add(f)} className="h-9 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-brand">Add</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
