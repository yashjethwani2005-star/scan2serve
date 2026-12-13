import { beforeEach, describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { CartProvider, useCart } from '../context/CartContext.jsx'

const wrapper = ({ children }) => <CartProvider>{children}</CartProvider>
const food = (id, price) => ({ id, name: `Food ${id}`, price, veg: true, image: null })
beforeEach(() => localStorage.clear())

describe('cart', () => {
  it('adds items, merges duplicates and totals correctly', () => {
    const { result } = renderHook(() => useCart(), { wrapper })
    act(() => { result.current.add(food(1, 240)); result.current.add(food(1, 240)); result.current.add(food(2, 60)) })
    expect(result.current.items).toHaveLength(2)
    expect(result.current.count).toBe(3)
    expect(result.current.subtotal).toBe(540)
  })
  it('decrease removes a line at zero, remove deletes it, clear empties', () => {
    const { result } = renderHook(() => useCart(), { wrapper })
    act(() => { result.current.add(food(1, 100)); result.current.add(food(2, 50)); result.current.add(food(3, 10)) })
    act(() => result.current.decrease(1))
    expect(result.current.items.map((i) => i.id)).toEqual([2, 3])
    act(() => result.current.remove(2))
    expect(result.current.items.map((i) => i.id)).toEqual([3])
    act(() => result.current.clear())
    expect(result.current.count).toBe(0)
  })
  it('persists to localStorage and restores', () => {
    const first = renderHook(() => useCart(), { wrapper })
    act(() => first.result.current.add(food(7, 99)))
    first.unmount()
    const second = renderHook(() => useCart(), { wrapper })
    expect(second.result.current.items[0]).toMatchObject({ id: 7, qty: 1 })
  })
  it('ignores corrupt stored data', () => {
    localStorage.setItem('scan2serve_cart_v2', 'not json')
    const { result } = renderHook(() => useCart(), { wrapper })
    expect(result.current.items).toEqual([])
  })
})
