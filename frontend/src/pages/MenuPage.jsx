import { useRef, useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import Header from '../components/Header.jsx'
import Hero from '../components/Hero.jsx'
import FilterBar from '../components/FilterBar.jsx'
import FoodCard from '../components/FoodCard.jsx'
import CartDrawer from '../components/CartDrawer.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useMenuFilters } from '../hooks/useMenuFilters.js'
import { useCustomer } from '../context/CustomerContext.jsx'
import { formatINR } from '../utils.js'

export default function MenuPage() {
  const { restaurant, categories, foods, table } = useCustomer()
  const [cartOpen, setCartOpen] = useState(false)
  const searchRef = useRef(null)
  const f = useMenuFilters(foods)
  const { count, subtotal } = useCart()
  const tableLabel = table.label

  return (
    <div className="min-h-screen pb-28">
      <Header restaurant={restaurant} tableLabel={tableLabel} onSearch={() => searchRef.current?.focus()} onCart={() => setCartOpen(true)} />
      <Hero restaurant={restaurant} tableLabel={tableLabel} featured={foods.filter((x) => x.featured && x.available)} />
      <FilterBar categories={categories} f={f} />
      <main className="mx-auto max-w-5xl px-4">
        <input ref={searchRef} type="search" value={f.query} onChange={(e) => f.setQuery(e.target.value)} placeholder="Search dishes by name" aria-label="Search dishes" className="mb-4 h-12 w-full rounded-full bg-white px-5 text-sm ring-1 ring-black/10" />
        {f.filtered.length === 0 ? (
          <p className="py-16 text-center text-sm text-ink/60">No dishes match these filters. Try clearing the search or a filter.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {f.filtered.map((food) => <FoodCard key={food.id} food={food} />)}
          </div>
        )}
      </main>
      {count > 0 && !cartOpen && (
        <button onClick={() => setCartOpen(true)} className="fixed inset-x-4 bottom-4 z-30 mx-auto flex h-14 max-w-md items-center justify-between rounded-full bg-ink px-6 font-semibold text-white shadow-lg">
          <span className="flex items-center gap-2"><ShoppingBag size={18} />{count} {count === 1 ? 'item' : 'items'}</span>
          <span>View cart · {formatINR(subtotal)}</span>
        </button>
      )}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  )
}
