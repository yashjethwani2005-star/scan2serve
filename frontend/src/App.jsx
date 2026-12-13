import { Routes, Route, Navigate } from 'react-router-dom'
import CustomerLayout from './layouts/CustomerLayout.jsx'
import MenuPage from './pages/MenuPage.jsx'
import CheckoutPage from './pages/CheckoutPage.jsx'
import OrderPage from './pages/OrderPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import StaffLayout from './layouts/StaffLayout.jsx'
import TablesPage from './pages/admin/TablesPage.jsx'
import DashboardPage from './pages/admin/DashboardPage.jsx'
import OrdersPage from './pages/admin/OrdersPage.jsx'
import FoodsPage from './pages/admin/FoodsPage.jsx'
import KitchenPage from './pages/kitchen/KitchenPage.jsx'
import CategoriesPage from './pages/admin/CategoriesPage.jsx'

function Home() {
  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center px-6 text-center">
      <h1 className="text-xl font-extrabold">Scan the QR code on your table</h1>
      <p className="mt-2 text-sm text-ink/60">Your table's QR code opens the menu for that table.</p>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/r/:slug/table/:token" element={<CustomerLayout />}>
        <Route index element={<MenuPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
      </Route>
      <Route path="/order/:accessToken" element={<OrderPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/kitchen" element={<StaffLayout allow={['admin', 'kitchen']} />}>
        <Route index element={<KitchenPage />} />
      </Route>
      <Route path="/admin" element={<StaffLayout allow={['admin']} />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="foods" element={<FoodsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="tables" element={<TablesPage />} />
      </Route>
      <Route path="*" element={<p className="p-8 text-center">Page not found.</p>} />
    </Routes>
  )
}
