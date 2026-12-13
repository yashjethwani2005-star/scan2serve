import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const CartContext = createContext(null)
const KEY = 'scan2serve_cart_v2'

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(raw) ? raw : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* storage unavailable */ }
  }, [items])

  const api = useMemo(() => {
    const add = (food) =>
      setItems((prev) => {
        const found = prev.find((i) => i.id === food.id)
        if (found) return prev.map((i) => (i.id === food.id ? { ...i, qty: i.qty + 1 } : i))
        return [...prev, { id: food.id, name: food.name, price: food.price, veg: food.veg, image: food.image, qty: 1 }]
      })
    const decrease = (id) =>
      setItems((prev) => prev.flatMap((i) => (i.id !== id ? [i] : i.qty > 1 ? [{ ...i, qty: i.qty - 1 }] : [])))
    const remove = (id) => setItems((prev) => prev.filter((i) => i.id !== id))
    const clear = () => setItems([])
    const count = items.reduce((s, i) => s + i.qty, 0)
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0)
    return { items, add, decrease, remove, clear, count, subtotal }
  }, [items])

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>
}

export const useCart = () => useContext(CartContext)
