import { describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useMenuFilters } from '../hooks/useMenuFilters.js'

const foods = [
  { id: 1, category: 10, name: 'Paneer Tikka', price: 240, veg: true, available: true },
  { id: 2, category: 10, name: 'Chicken Tikka', price: 290, veg: false, available: true },
  { id: 3, category: 20, name: 'Pepperoni Pizza', price: 399, veg: false, available: false },
  { id: 4, category: 20, name: 'Margherita Pizza', price: 299, veg: true, available: true },
]
const names = (r) => r.current.filtered.map((f) => f.name)

describe('menu filters', () => {
  it('searches by name, case-insensitively', () => {
    const { result } = renderHook(() => useMenuFilters(foods))
    act(() => result.current.setQuery('  PIZZA '))
    expect(names(result)).toEqual(['Pepperoni Pizza', 'Margherita Pizza'])
  })
  it('filters by category, veg-only and available-only together', () => {
    const { result } = renderHook(() => useMenuFilters(foods))
    act(() => result.current.setCategory(20))
    expect(names(result)).toHaveLength(2)
    act(() => result.current.setVegOnly(true))
    expect(names(result)).toEqual(['Margherita Pizza'])
    act(() => { result.current.setVegOnly(false); result.current.setAvailableOnly(true) })
    expect(names(result)).toEqual(['Margherita Pizza'])
  })
  it('sorts by price both ways without mutating the source', () => {
    const { result } = renderHook(() => useMenuFilters(foods))
    act(() => result.current.setSort('low'))
    expect(result.current.filtered.map((f) => f.price)).toEqual([240, 290, 299, 399])
    act(() => result.current.setSort('high'))
    expect(result.current.filtered.map((f) => f.price)).toEqual([399, 299, 290, 240])
    expect(foods[0].id).toBe(1)
  })
})
