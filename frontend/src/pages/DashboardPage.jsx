import { useEffect, useState } from 'react'
import {
  BarChart3,
  Boxes,
  ClipboardList,
  Headphones,
  Package,
  Settings,
  Shield,
  Users,
} from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import ProductsModule from '../components/dashboard/ProductsModule'
import { InventoryModule, OrdersModule } from '../components/dashboard/InventoryOrdersModules'
import { RolesPolicyModule, UsersModule } from '../components/dashboard/UsersRolesModules'
import { ProfileModule, SupportModule } from '../components/dashboard/SupportProfileModules'

const MODULE_META = [
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'products', label: 'Product Management', icon: Package },
  { id: 'inventory', label: 'Inventory Management', icon: Boxes },
  { id: 'orders', label: 'Order Management', icon: ClipboardList },
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'customers', label: 'Customer Management', icon: Users },
  { id: 'support', label: 'Support Management', icon: Headphones },
  { id: 'roles', label: 'Role & Policy Admin', icon: Shield },
  { id: 'profile', label: 'Profile & Settings', icon: Settings },
]

export default function DashboardPage() {
  const { user, hasModule } = useAuth()
  const allowedModules = MODULE_META.filter((m) => hasModule(m.id))
  const [activeTab, setActiveTab] = useState(allowedModules[0]?.id || 'profile')
  const [reports, setReports] = useState(null)

  useEffect(() => {
    if (allowedModules.length > 0 && !allowedModules.some((m) => m.id === activeTab)) {
      setActiveTab(allowedModules[0].id)
    }
  }, [user])

  useEffect(() => {
    if (hasModule('reports')) {
      api.get('/reports/').then((res) => setReports(res.data)).catch(() => {})
    }
  }, [user])

  return (
    <div className="fade-enter mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 rounded-3xl bg-[#153326] p-6 text-[#FAF7F2] sm:flex sm:items-center sm:justify-between sm:p-8">
        <div>
          <span className="inline-block rounded-full bg-white/12 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#E5A952]">
            {user.primary_role.replace('_', ' ')} Workspace
          </span>
          <h1 className="mt-2.5 text-3xl font-bold text-white">Welcome, {user.full_name}</h1>
        </div>
        <p className="mt-3 text-xs text-[#C7D7CC] sm:mt-0">
          {allowedModules.length} permitted modules &middot; Server-enforced RBAC
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
        <aside aria-label="Dashboard modules" className="harvest-card h-fit space-y-1 p-3">
          {allowedModules.map((mod) => {
            const Icon = mod.icon
            const active = activeTab === mod.id
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveTab(mod.id)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-[#153326] text-white shadow-xs'
                    : 'text-[#344038] hover:bg-[#FAF7F2] hover:text-[#153326]'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#E5A952]' : 'text-[#647067]'}`} aria-hidden="true" />
                {mod.label}
              </button>
            )
          })}
        </aside>

        <section>
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="harvest-card p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#647067]">Scope</p>
                  <p className="mt-1.5 font-display text-2xl font-bold capitalize text-[#153326]">{reports?.scope || '—'}</p>
                </div>
                <div className="harvest-card p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#647067]">Products</p>
                  <p className="mt-1.5 font-display text-3xl font-bold text-[#153326]">{reports?.total_products ?? 0}</p>
                </div>
                <div className="harvest-card p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#647067]">Orders</p>
                  <p className="mt-1.5 font-display text-3xl font-bold text-[#153326]">{reports?.total_orders ?? 0}</p>
                </div>
                <div className="harvest-card p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#647067]">Revenue</p>
                  <p className="mt-1.5 font-display text-3xl font-bold text-[#C86D2D]">${reports?.total_revenue ?? '0.00'}</p>
                </div>
              </div>

              {reports?.low_stock_items?.length > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                  <h2 className="font-sans text-sm font-bold text-amber-900">Low Stock Alerts (&le; 10 units)</h2>
                  <ul className="mt-2 space-y-1 text-sm text-amber-800">
                    {reports.low_stock_items.map((item) => (
                      <li key={item.product_id}>
                        {item.name}: <strong>{item.quantity}</strong> left
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {activeTab === 'products' && <ProductsModule />}
          {activeTab === 'inventory' && <InventoryModule />}
          {activeTab === 'orders' && <OrdersModule />}
          {activeTab === 'users' && <UsersModule />}
          {activeTab === 'customers' && <UsersModule customersOnly />}
          {activeTab === 'support' && <SupportModule />}
          {activeTab === 'roles' && <RolesPolicyModule />}
          {activeTab === 'profile' && <ProfileModule />}
        </section>
      </div>
    </div>
  )
}
