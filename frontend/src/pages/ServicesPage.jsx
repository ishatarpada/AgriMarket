import { Link } from 'react-router-dom'
import { BarChart3, Headphones, PackageCheck, ShieldCheck, ShoppingBag, Tractor } from 'lucide-react'

const SERVICES = [
  {
    icon: Tractor,
    title: 'Farmer Harvest Listings',
    desc: 'Create catalog items, upload verified product images, assign categories, and track inventory in real time.',
  },
  {
    icon: ShoppingBag,
    title: 'Customer Marketplace & Checkout',
    desc: 'Browse real-time availability, manage cart quantities, validate delivery addresses, and pay securely.',
  },
  {
    icon: PackageCheck,
    title: 'Seller Inventory Control',
    desc: 'Manage stock levels, fulfill customer orders, and configure bank settlement details.',
  },
  {
    icon: Headphones,
    title: 'Dedicated Support Desk',
    desc: 'Customers raise support tickets while Support Staff track and resolve inquiries with scoped order visibility.',
  },
  {
    icon: BarChart3,
    title: 'Scoped Analytics & Reporting',
    desc: 'Farmers and Sellers inspect their own sales metrics while Admins monitor platform-wide KPIs and low-stock alerts.',
  },
  {
    icon: ShieldCheck,
    title: 'RBAC Policy Administration',
    desc: 'Super Admins dynamically configure role permissions across all platform modules.',
  },
]

export default function ServicesPage() {
  return (
    <div className="fade-enter mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="max-w-2xl">
        <span className="text-xs font-bold tracking-wider text-[#C86D2D] uppercase">Capabilities</span>
        <h1 className="mt-2 text-4xl font-bold text-[#153326]">Platform Services</h1>
        <p className="mt-3 text-base text-[#5C645E]">
          Purpose-built operations for every stage of farm-to-market commerce.
        </p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {SERVICES.map((svc) => (
          <div key={svc.title} className="harvest-card harvest-card-interactive p-6">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6EFE9] text-[#153326]">
              <svc.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-xl font-bold text-[#153326]">{svc.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5C645E]">{svc.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-3xl bg-[#153326] p-8 text-[#FAF7F2] sm:flex sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Ready to step inside?</h2>
          <p className="mt-1 text-sm text-[#C7D7CC]">
            Browse live harvest listings or register as a Customer, Farmer, or Seller.
          </p>
        </div>
        <div className="mt-5 flex gap-3 sm:mt-0">
          <Link to="/shop" className="rounded-full bg-[#C86D2D] px-5 py-2.5 text-sm font-semibold text-white">
            Open Market
          </Link>
          <Link to="/register" className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold text-white">
            Register
          </Link>
        </div>
      </div>
    </div>
  )
}
