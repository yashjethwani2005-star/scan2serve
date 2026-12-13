export default function FilterBar({ categories, f }) {
  const tabs = [{ id: 'all', name: 'All items' }, ...categories]
  const chip = (on) => `shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${on ? 'bg-brand text-white' : 'bg-white text-ink ring-1 ring-black/10 hover:bg-cream'}`
  return (
    <div className="sticky top-[var(--header-h,67px)] z-20 bg-paper/95 py-3 backdrop-blur">
      <div className="mx-auto max-w-5xl space-y-3 px-4">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="tablist" aria-label="Categories">
          {tabs.map((c) => (
            <button key={c.id} role="tab" aria-selected={f.category === c.id} onClick={() => f.setCategory(c.id)} className={chip(f.category === c.id)}>{c.name}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button aria-pressed={f.vegOnly} onClick={() => f.setVegOnly(!f.vegOnly)} className={chip(f.vegOnly)}>Veg only</button>
          <button aria-pressed={f.availableOnly} onClick={() => f.setAvailableOnly(!f.availableOnly)} className={chip(f.availableOnly)}>Available now</button>
          <label className="ml-auto flex items-center gap-2">
            <span className="text-ink/60">Sort</span>
            <select value={f.sort} onChange={(e) => f.setSort(e.target.value)} className="rounded-full bg-white px-3 py-2 ring-1 ring-black/10">
              <option value="default">Menu order</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
            </select>
          </label>
        </div>
      </div>
    </div>
  )
}
