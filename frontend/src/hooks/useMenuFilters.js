import { useMemo, useState } from 'react'

export function useMenuFilters(foods) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [vegOnly, setVegOnly] = useState(false)
  const [availableOnly, setAvailableOnly] = useState(false)
  const [sort, setSort] = useState('default')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = foods.filter(
      (f) =>
        (category === 'all' || f.category === category) &&
        (!vegOnly || f.veg) &&
        (!availableOnly || f.available) &&
        (!q || f.name.toLowerCase().includes(q))
    )
    if (sort === 'low') list = [...list].sort((a, b) => a.price - b.price)
    if (sort === 'high') list = [...list].sort((a, b) => b.price - a.price)
    return list
  }, [foods, query, category, vegOnly, availableOnly, sort])

  return { filtered, query, setQuery, category, setCategory, vegOnly, setVegOnly, availableOnly, setAvailableOnly, sort, setSort }
}
