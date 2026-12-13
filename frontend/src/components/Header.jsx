import { useEffect, useRef } from 'react'
import { Search, ShoppingBag, MapPin, Clock } from 'lucide-react'
import { useCart } from '../context/CartContext.jsx'

export default function Header({ restaurant, tableLabel, onSearch, onCart }) {
  const { count } = useCart()
  const ref = useRef(null)
  useEffect(() => {  // lets the sticky category bar sit exactly under the header, even if the header wraps
    const el = ref.current
    const set = () => document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`)
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <header ref={ref} className="sticky top-0 z-30 border-b border-black/5 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand text-lg font-extrabold text-white" aria-hidden="true">S2</div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-extrabold leading-tight">{restaurant.name}</h1>
          <p className="flex items-center gap-1 truncate text-xs text-ink/60"><MapPin size={12} />{restaurant.address}</p>
        </div>
        <span className="hidden items-center gap-1 text-xs text-ink/60 md:flex"><Clock size={14} />{restaurant.hours}</span>
        <span className="rounded-full bg-cream px-3 py-1 text-xs font-bold text-brand">{tableLabel}</span>
        <button onClick={onSearch} aria-label="Search menu" className="grid h-10 w-10 place-items-center rounded-full hover:bg-cream"><Search size={20} /></button>
        <button onClick={onCart} aria-label={`Open cart, ${count} items`} className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-cream">
          <ShoppingBag size={20} />
          {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold text-white">{count}</span>}
        </button>
      </div>
    </header>
  )
}
