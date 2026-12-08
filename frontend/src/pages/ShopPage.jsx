import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PackageCheck, Search, ShoppingBag } from 'lucide-react'
import api, { asArray } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function ShopPage() {
  const { user, hasPermission } = useAuth()
  const [searchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState(searchParams.get('category') || '')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [toast, setToast] = useState('')

  const loadProducts = async () => {
    const params = {}
    if (search.trim()) params.search = search.trim()
    if (category) params.category = category
    if (inStockOnly) params.in_stock = 'true'
    const res = await api.get('/products/', { params })
    setProducts(asArray(res.data))
  }

  useEffect(() => {
    api.get('/categories/').then((res) => setCategories(asArray(res.data))).catch(() => {})
  }, [])

  useEffect(() => {
    loadProducts()
  }, [category, inStockOnly])

  const handleAddToCart = async (productId) => {
    if (!user) {
      setToast('Please sign in with a Customer account to add items to cart.')
      return
    }
    try {
      await api.post('/cart/items/', { product_id: productId, quantity: 1 })
      setToast('Added to cart!')
    } catch (err) {
      setToast(err.response?.data?.detail || 'Could not add item to cart.')
    }
  }

  return (
    <div className="fade-enter mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-[#E7E0D3] bg-[#F2ECE1]/75 p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="text-xs font-bold tracking-wider text-[#C86D2D] uppercase">Live Inventory</span>
            <h1 className="mt-1 text-4xl font-bold text-[#153326]">Harvest Marketplace</h1>
            <p className="mt-1.5 text-sm text-[#5C645E]">
              Explore organic produce, heritage grains, honey, and farm supplies.
            </p>
          </div>

          <search>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                loadProducts()
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <label htmlFor="shop-search" className="visually-hidden">
                Search products
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#647067]" aria-hidden="true" />
                <input
                  id="shop-search"
                  type="search"
                  placeholder="Search harvest..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="rounded-full border border-[#DFD6C7] bg-white py-2.5 pr-4 pl-10 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-[#153326] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1F4D3A]"
              >
                Search
              </button>
            </form>
          </search>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategory('')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              category === ''
                ? 'bg-[#153326] text-white'
                : 'border border-[#DFD6C7] bg-white text-[#344038] hover:bg-[#FAF7F2]'
            }`}
          >
            All Harvests
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.slug)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                category === c.slug
                  ? 'bg-[#153326] text-white'
                  : 'border border-[#DFD6C7] bg-white text-[#344038] hover:bg-[#FAF7F2]'
              }`}
            >
              {c.name}
            </button>
          ))}

          <label className="ml-auto inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#DFD6C7] bg-white px-4 py-1.5 text-xs font-semibold text-[#344038]">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#153326]"
            />
            In stock only
          </label>
        </div>
      </div>

      {toast && (
        <div role="status" aria-live="polite" className="mt-5 rounded-2xl border border-[#C7D7CC] bg-[#E6EFE9] px-4 py-3 text-sm font-medium text-[#153326]">
          {toast}
        </div>
      )}

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <article key={product.id} className="harvest-card harvest-card-interactive flex flex-col overflow-hidden">
            <Link to={`/shop/${product.id}`} className="relative aspect-[16/10] bg-[#EFE9DD]">
              {product.images?.[0]?.image_url ? (
                <img src={product.images[0].image_url} alt={product.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#647067]">No image</div>
              )}
              <span
                className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold shadow-xs ${
                  product.in_stock ? 'bg-[#FAF7F2]/95 text-[#153326]' : 'bg-[#FEF2F2]/95 text-[#B91C1C]'
                }`}
              >
                {product.in_stock ? (
                  <>
                    <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {product.quantity} in stock
                  </>
                ) : (
                  'Product Out of Stock'
                )}
              </span>
            </Link>

            <div className="flex flex-1 flex-col p-5">
              <span className="text-xs font-semibold text-[#C86D2D]">{product.category_name}</span>
              <h2 className="mt-1 font-display text-xl font-bold text-[#153326]">
                <Link to={`/shop/${product.id}`} className="hover:text-[#C86D2D]">
                  {product.name}
                </Link>
              </h2>
              <p className="mt-1 text-xs text-[#647067]">By {product.seller_name}</p>
              <p className="mt-2.5 line-clamp-2 text-sm text-[#5C645E]">{product.description}</p>

              <div className="mt-auto flex items-center justify-between border-t border-[#F0EAE0] pt-4">
                <span className="text-xl font-bold text-[#153326]">${product.price}</span>
                <div className="flex gap-2">
                  <Link
                    to={`/shop/${product.id}`}
                    className="rounded-full border border-[#DFD6C7] px-3.5 py-2 text-xs font-semibold text-[#344038] hover:bg-[#FAF7F2]"
                  >
                    Details
                  </Link>
                  {product.in_stock && (!user || hasPermission('orders.create')) && (
                    <button
                      type="button"
                      onClick={() => handleAddToCart(product.id)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#153326] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1F4D3A]"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                      Add to Cart
                    </button>
                  )}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
