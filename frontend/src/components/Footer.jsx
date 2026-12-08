import { Link } from 'react-router-dom'
import { ShieldCheck, Sprout } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="border-t border-[#E7E0D3] bg-[#153326] text-[#E6EFE9]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
              <Sprout className="h-5 w-5 text-[#E5A952]" aria-hidden="true" />
            </span>
            <span className="font-display text-xl font-bold text-white">AgriMarket</span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#C7D7CC]">
            Connecting verified growers, rural merchants, customers, and support teams on one
            transparent React, Django &amp; MySQL commerce platform.
          </p>
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs text-[#E5A952]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Session-cookie + CSRF + Server RBAC Protected
          </p>
        </div>

        <div>
          <h2 className="font-sans text-xs font-bold tracking-wider text-[#E5A952] uppercase">Explore</h2>
          <ul className="mt-3 space-y-2 text-sm text-[#C7D7CC]">
            <li><Link to="/" className="hover:text-white">Home</Link></li>
            <li><Link to="/shop" className="hover:text-white">Harvest Market</Link></li>
            <li><Link to="/about" className="hover:text-white">Our Story</Link></li>
            <li><Link to="/services" className="hover:text-white">Services</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-sans text-xs font-bold tracking-wider text-[#E5A952] uppercase">Account &amp; Help</h2>
          <ul className="mt-3 space-y-2 text-sm text-[#C7D7CC]">
            <li><Link to="/login" className="hover:text-white">Sign in</Link></li>
            <li><Link to="/register" className="hover:text-white">Create Account</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact &amp; FAQs</Link></li>
            <li><Link to="/dashboard" className="hover:text-white">Role Dashboard</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
