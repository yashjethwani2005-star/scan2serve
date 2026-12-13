import { Navigate, NavLink, Outlet } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'

const ADMIN_LINKS = [['/admin/dashboard', 'Dashboard'], ['/admin/orders', 'Orders'], ['/admin/foods', 'Food'], ['/admin/categories', 'Categories'], ['/admin/tables', 'Tables & QR']]

export default function StaffLayout({ allow }) {
  const { user, loading, logout } = useAuth()
  if (loading) return <p className="p-8 text-center text-sm text-ink/60">Loading…</p>
  if (!user) return <Navigate to="/login" replace />
  if (!allow.includes(user.role)) return <Navigate to={user.role === 'kitchen' ? '/kitchen' : '/login'} replace />

  const links = user.role === 'admin' ? [...ADMIN_LINKS, ['/kitchen', 'Kitchen']] : [['/kitchen', 'Kitchen']]
  const link = ({ isActive }) => `shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${isActive ? 'bg-brand text-white' : 'hover:bg-cream'}`
  return (
    <div className="min-h-screen">
      <header className="border-b border-black/5 bg-white print:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand font-extrabold text-white" aria-hidden="true">S2</div>
          <nav className="no-scrollbar flex flex-1 gap-1 overflow-x-auto">
            {links.map(([to, label]) => <NavLink key={to} to={to} className={link}>{label}</NavLink>)}
          </nav>
          <span className="hidden text-sm text-ink/60 sm:block">{user.restaurant.name}</span>
          <button onClick={logout} aria-label="Log out" className="grid h-10 w-10 place-items-center rounded-full hover:bg-cream"><LogOut size={18} /></button>
        </div>
      </header>
      <Outlet />
    </div>
  )
}
