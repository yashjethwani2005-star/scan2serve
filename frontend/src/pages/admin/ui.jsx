export const input = 'h-11 w-full rounded-xl bg-white px-3 text-sm ring-1 ring-black/10'
export const btnDark = 'h-10 rounded-full bg-ink px-4 text-sm font-semibold text-white'
export const btnBrand = 'h-10 rounded-full bg-brand px-4 text-sm font-semibold text-white disabled:opacity-50'
export const btnSoft = 'h-9 rounded-full bg-cream px-3 text-xs font-semibold'

export function Page({ title, actions, children }) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>
      {children}
    </main>
  )
}

export function Errors({ list }) {
  if (!list || list.length === 0) return null
  return <div role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{list.map((m) => <p key={m}>{m}</p>)}</div>
}
