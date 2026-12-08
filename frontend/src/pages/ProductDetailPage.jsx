import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, CheckCircle2, ShoppingBag } from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function ProductDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, hasPermission } = useAuth()
  const [product, setProduct] = useState(null)
  const [availability, setAvailability] = useState(null)
  const [quantity, setQuantity] = useState('1')
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  useEffect(() => {
    api.get(`/products/${id}/`).then((res) => setProduct(res.data)).catch(() => {})
    api.get(`/products/${id}/availability/`).then((res) => setAvailability(res.data)).catch(() => {})
  }, [id])

  if (!product) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-[#5C645E]">Loading harvest details...</div>
    )
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!user) {
      navigate('/login', { state: { from: `/shop/${id}` } })
      return
    }
    const qty = Number(quantity)
    if (!Number.isInteger(qty) || qty <= 0) {
      setFeedback({ type: 'error', text: 'Invalid quantity. Enter a whole number greater than 0.' })
      return
    }
    try {
      await api.post('/cart/items/', { product_id: product.id, quantity: qty })
      setFeedback({ type: 'success', text: 'Added to cart! Proceed to Cart when ready to checkout.' })
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.detail || 'Could not add to cart.' })
    }
  }

  const isAvailable = availability ? availability.in_stock : product.in_stock

  return (
    <div className="fade-enter mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#153326] hover:text-[#C86D2D]">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Harvest Market
      </Link>

      <div className="harvest-card mt-6 grid gap-8 p-6 sm:p-8 md:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-2xl bg-[#EFE9DD]">
          {product.images?.[0]?.image_url ? (
            <img src={product.images[0].image_url} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-[#647067]">No image</div>
          )}
        </div>

        <div className="flex flex-col">
          <span className="text-xs font-bold tracking-wider text-[#C86D2D] uppercase">
            {product.category_name}
          </span>
          <h1 className="mt-2 text-3xl font-bold text-[#153326]">{product.name}</h1>
          <p className="mt-1 text-sm text-[#647067]">Sold by {product.seller_name}</p>
          <p className="mt-4 font-display text-3xl font-bold text-[#153326]">${product.price}</p>
          <p className="mt-4 text-sm leading-relaxed text-[#4B554E]">{product.description}</p>

          <div className="mt-6 rounded-2xl border border-[#E7E0D3] bg-[#FAF7F2] p-4">
            {isAvailable ? (
              <p className="flex items-center gap-2 text-sm font-semibold text-[#153326]">
                <CheckCircle2 className="h-4 w-4 text-[#1F4D3A]" aria-hidden="true" />
                In Stock ({availability?.quantity ?? product.quantity} available)
              </p>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-[#B91C1C]">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  Product Out of Stock
                </p>
                <Link to="/shop" className="text-xs font-semibold text-[#153326] underline">
                  Browse again
                </Link>
              </div>
            )}
          </div>

          {feedback.text && (
            <div
              role="status"
              className={`mt-4 rounded-xl px-4 py-3 text-sm ${
                feedback.type === 'success' ? 'bg-[#E6EFE9] text-[#153326]' : 'bg-red-50 text-red-700'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {isAvailable && (!user || hasPermission('orders.create')) && (
            <form onSubmit={handleAdd} className="mt-6 flex items-end gap-3">
              <div>
                <label htmlFor="detail-qty" className="block text-xs font-semibold text-[#344038]">
                  Quantity
                </label>
                <input
                  id="detail-qty"
                  type="number"
                  min={1}
                  max={availability?.quantity ?? product.quantity}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="mt-1 w-24 rounded-xl border border-[#DFD6C7] bg-[#FAF7F2] px-3 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#153326] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1F4D3A]"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                Add to Cart
              </button>
            </form>
          )}

          {feedback.type === 'success' && (
            <Link
              to="/cart"
              className="mt-3 block rounded-full border border-[#153326] px-5 py-2.5 text-center text-sm font-semibold text-[#153326] hover:bg-[#E6EFE9]"
            >
              Go to Cart &amp; Checkout
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
