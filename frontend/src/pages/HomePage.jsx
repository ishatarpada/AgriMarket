import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Headphones,
  Leaf,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Store,
  Tractor,
  Truck,
  UserCheck,
} from 'lucide-react'
import api, { asArray } from '../api/client'

const ROLE_CARDS = [
  { icon: Tractor, role: 'Farmer', desc: 'List seasonal harvests, upload photos, track stock, and fulfill orders directly.' },
  { icon: Store, role: 'Seller', desc: 'Manage regional storefronts, pricing, inventory alerts, and sales reports.' },
  { icon: ShoppingBag, role: 'Customer', desc: 'Browse verified availability, validate addresses, and track every order.' },
  { icon: Headphones, role: 'Support Staff', desc: 'Resolve assigned tickets with scoped customer and order visibility.' },
  { icon: UserCheck, role: 'Admin', desc: 'Oversee users, products, inventory, orders, and platform metrics.' },
  { icon: ShieldCheck, role: 'Super Admin', desc: 'Configure roles, permission policies, and platform-wide governance.' },
]

export default function HomePage() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [faqs, setFaqs] = useState([])

  useEffect(() => {
    api.get('/products/').then((res) => setProducts(asArray(res.data).slice(0, 4))).catch(() => {})
    api.get('/categories/').then((res) => setCategories(asArray(res.data))).catch(() => {})
    api.get('/faqs/').then((res) => setFaqs(asArray(res.data).slice(0, 3))).catch(() => {})
  }, [])

  return (
    <div className="fade-enter">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden border-b border-[#E7E0D3] bg-[#153326] text-[#FAF7F2]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-[#C86D2D]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-[#40916C]/25 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-24">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#E5A952]">
              <Sprout className="h-4 w-4" aria-hidden="true" />
              Season-Fresh &middot; Verified Origin &middot; Role-Secured
            </span>
            <h1 className="harvest-hero-title mt-5 font-bold text-white">
              Harvested with care, delivered with complete transparency.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#D8E5DD] sm:text-lg">
              AgriMarket brings local farmers, rural merchants, and households together—backed by real-time
              MySQL inventory verification, role-scoped dashboards, and session-protected checkout.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-[#C86D2D] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#AE591E]"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                Explore Harvest Market
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Create Account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {categories.length > 0 && (
              <div className="mt-10 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold tracking-wider text-[#9DB8A6] uppercase">Browse:</span>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                    className="rounded-full border border-white/15 bg-white/8 px-3.5 py-1 text-xs font-medium text-[#E6EFE9] transition hover:bg-white/20"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-5">
            {[
              { icon: Leaf, title: 'Farm-Direct Supply', desc: 'Traceable listings straight from verified growers and rural sellers.' },
              { icon: Truck, title: 'Atomic Stock Lock', desc: 'Inventory verified in MySQL before payment confirmation.' },
              { icon: ShieldCheck, title: '6-Role RBAC', desc: 'Server-checked permissions tailored to every participant.' },
              { icon: Lock, title: '4-Layer Defense', desc: 'HttpOnly sessions, CSRF validation, rate limits & ORM.' },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-white/15 bg-white/8 p-5 backdrop-blur-sm"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E5A952]/20 text-[#E5A952]">
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-3.5 font-sans text-sm font-bold text-white">{item.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#C7D7CC]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-bold tracking-wider text-[#C86D2D] uppercase">Fresh Today</span>
            <h2 className="mt-1 text-3xl font-bold text-[#153326]">Featured Harvest Listings</h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#153326] hover:text-[#C86D2D]"
          >
            View full catalog <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <article key={product.id} className="harvest-card harvest-card-interactive flex flex-col overflow-hidden">
              <Link to={`/shop/${product.id}`} className="relative aspect-[4/3] bg-[#EFE9DD]">
                {product.images?.[0]?.image_url ? (
                  <img src={product.images[0].image_url} alt={product.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-[#647067]">No image</div>
                )}
                <span
                  className={`absolute top-3 right-3 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-xs ${
                    product.in_stock
                      ? 'bg-[#FAF7F2]/95 text-[#153326]'
                      : 'bg-[#FEF2F2]/95 text-[#B91C1C]'
                  }`}
                >
                  {product.in_stock ? `${product.quantity} in stock` : 'Out of Stock'}
                </span>
              </Link>
              <div className="flex flex-1 flex-col p-5">
                <span className="text-xs font-semibold text-[#C86D2D]">{product.category_name}</span>
                <h3 className="mt-1 font-display text-lg font-bold leading-snug text-[#153326]">
                  <Link to={`/shop/${product.id}`} className="hover:text-[#C86D2D]">
                    {product.name}
                  </Link>
                </h3>
                <p className="mt-1.5 line-clamp-2 text-xs text-[#5C645E]">{product.description}</p>
                <div className="mt-auto flex items-center justify-between border-t border-[#F0EAE0] pt-4">
                  <span className="text-lg font-bold text-[#153326]">${product.price}</span>
                  <Link
                    to={`/shop/${product.id}`}
                    className="rounded-full bg-[#E6EFE9] px-3.5 py-1.5 text-xs font-semibold text-[#153326] transition hover:bg-[#153326] hover:text-white"
                  >
                    Inspect
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Role Ecosystem */}
      <section className="border-y border-[#E7E0D3] bg-[#F2ECE1]/70">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold tracking-wider text-[#C86D2D] uppercase">Ecosystem</span>
            <h2 className="mt-1 text-3xl font-bold text-[#153326]">One Platform, Six Dedicated Workspaces</h2>
            <p className="mt-2 text-sm text-[#5C645E]">
              Every user lands on a role-aware dashboard enforced on both the React UI and Django REST backend.
            </p>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ROLE_CARDS.map((card) => (
              <div key={card.role} className="harvest-card p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6EFE9] text-[#153326]">
                    <card.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#153326]">{card.role}</h3>
                </div>
                <p className="mt-3 text-sm text-[#5C645E]">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      {faqs.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="text-3xl font-bold text-[#153326]">Common Questions</h2>
          <div className="mt-7 grid gap-6 md:grid-cols-3">
            {faqs.map((faq) => (
              <div key={faq.id} className="harvest-card p-6">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1F4D3A]" aria-hidden="true" />
                  <h3 className="font-semibold text-[#153326]">{faq.question}</h3>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#5C645E]">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
