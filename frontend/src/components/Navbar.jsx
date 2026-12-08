import { useRef } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Leaf, LogOut, Menu, ShoppingBag, Sprout, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Harvest Market' },
  { to: '/about', label: 'Our Story' },
  { to: '/services', label: 'Services' },
  { to: '/contact', label: 'Contact' },
]

export default function Navbar() {
  const { user, logout, hasPermission } = useAuth()
  const navigate = useNavigate()
  const mobileMenuRef = useRef(null)

  const closeMobileMenu = () => {
    if (mobileMenuRef.current?.matches(':popover-open')) {
      mobileMenuRef.current.hidePopover()
    }
  }

  const handleLogout = async () => {
    await logout()
    closeMobileMenu()
    navigate('/login', { state: { loggedOut: true } })
  }

  const linkClass = ({ isActive }) =>
    `px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#153326] text-[#FAF7F2] shadow-xs'
        : 'text-[#344038] hover:bg-[#EFE9DD] hover:text-[#153326]'
    }`

  return (
    <header className="sticky top-0 z-30 border-b border-[#E7E0D3] bg-[#FAF7F2]/92 backdrop-blur-md">
      <div className="bg-[#153326] px-4 py-1.5 text-center text-xs font-medium text-[#E6EFE9]">
        <span className="inline-flex items-center gap-1.5">
          <Leaf className="h-3.5 w-3.5 text-[#E5A952]" aria-hidden="true" />
          Direct from verified farms &amp; local merchants &middot; Live MySQL inventory &amp; RBAC protected
        </span>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link to="/" className="flex items-center gap-3 text-[#153326]">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#153326] text-[#FAF7F2] shadow-xs">
            <Sprout className="h-5 w-5 text-[#E5A952]" aria-hidden="true" />
          </span>
          <div>
            <span className="font-display block text-xl font-bold leading-none tracking-tight">
              AgriMarket
            </span>
            <span className="text-[11px] font-medium tracking-wider text-[#647067] uppercase">
              Organic Harvest
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-3" aria-label="Primary">
          <ul className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.to === '/'} className={linkClass}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="hidden items-center gap-2.5 border-l border-[#DFD6C7] pl-4 md:flex">
            {user ? (
              <>
                {hasPermission('orders.create') && (
                  <NavLink to="/cart" className={linkClass}>
                    <span className="inline-flex items-center gap-1.5">
                      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                      Cart
                    </span>
                  </NavLink>
                )}
                <NavLink to="/dashboard" className={linkClass}>
                  <span className="inline-flex items-center gap-1.5">
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    Dashboard
                  </span>
                </NavLink>
                <span className="rounded-full border border-[#C7D7CC] bg-[#E6EFE9] px-3 py-1 text-xs font-semibold text-[#153326] capitalize">
                  {user.primary_role.replace('_', ' ')}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD6C7] bg-white px-3.5 py-2 text-sm font-medium text-[#344038] hover:border-[#C86D2D] hover:text-[#9A3412]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>
                  Sign in
                </NavLink>
                <Link
                  to="/register"
                  className="rounded-full bg-[#C86D2D] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#AE591E]"
                >
                  Join Market
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            popoverTarget="mobile-site-menu"
            popoverTargetAction="toggle"
            aria-controls="mobile-site-menu"
            aria-label="Toggle navigation menu"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[#DFD6C7] bg-white text-[#153326] md:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div
            id="mobile-site-menu"
            ref={mobileMenuRef}
            popover="auto"
            className="fixed inset-x-4 top-24 m-0 w-auto rounded-2xl border border-[#E7E0D3] bg-[#FAF7F2] p-4 shadow-2xl md:hidden"
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#E7E0D3] pb-2">
              <span className="font-display text-lg font-bold text-[#153326]">Menu</span>
              <button
                type="button"
                popoverTarget="mobile-site-menu"
                popoverTargetAction="hide"
                aria-label="Close navigation menu"
                className="rounded-xl p-1.5 text-[#5C645E] hover:bg-[#EFE9DD]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <ul className="space-y-1">
              {NAV_LINKS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    onClick={closeMobileMenu}
                    className={({ isActive }) =>
                      `block rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                        isActive ? 'bg-[#153326] text-[#FAF7F2]' : 'text-[#344038] hover:bg-[#EFE9DD]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
              {user ? (
                <>
                  {hasPermission('orders.create') && (
                    <li>
                      <NavLink
                        to="/cart"
                        onClick={closeMobileMenu}
                        className="block rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#344038] hover:bg-[#EFE9DD]"
                      >
                        Shopping Cart
                      </NavLink>
                    </li>
                  )}
                  <li>
                    <NavLink
                      to="/dashboard"
                      onClick={closeMobileMenu}
                      className="block rounded-xl bg-[#E6EFE9] px-3.5 py-2.5 text-sm font-semibold text-[#153326]"
                    >
                      Dashboard ({user.primary_role.replace('_', ' ')})
                    </NavLink>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[#9A3412] hover:bg-red-50"
                    >
                      Sign out
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <NavLink
                      to="/login"
                      onClick={closeMobileMenu}
                      className="block rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#344038] hover:bg-[#EFE9DD]"
                    >
                      Sign in
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/register"
                      onClick={closeMobileMenu}
                      className="block rounded-xl bg-[#C86D2D] px-3.5 py-2.5 text-center text-sm font-semibold text-white"
                    >
                      Join Market
                    </NavLink>
                  </li>
                </>
              )}
            </ul>
          </div>
        </nav>
      </div>
    </header>
  )
}
