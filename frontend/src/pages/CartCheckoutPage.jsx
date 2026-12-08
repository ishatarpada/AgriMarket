import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, CheckCircle2, CreditCard, MapPin, ShoppingBag, Trash2, XCircle } from 'lucide-react'
import api, { asArray } from '../api/client'

export default function CartCheckoutPage() {
  const [step, setStep] = useState('cart')
  const [cart, setCart] = useState({ items: [], subtotal: '0.00' })
  const [addresses, setAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState('')
  const [newAddress, setNewAddress] = useState({ line1: '', city: '', postal_code: '', country: 'India' })
  const [showNewAddress, setShowNewAddress] = useState(false)
  const [activeOrder, setActiveOrder] = useState(null)
  const [error, setError] = useState(null)
  const [cardLast4, setCardLast4] = useState('4242')

  const loadData = async () => {
    const [cartRes, addrRes] = await Promise.all([api.get('/cart/'), api.get('/addresses/')])
    setCart(cartRes.data?.items ? cartRes.data : { items: [], subtotal: '0.00' })
    const addrList = asArray(addrRes.data)
    setAddresses(addrList)
    if (addrList.length > 0 && !selectedAddressId) {
      setSelectedAddressId(String(addrList[0].id))
    }
  }

  useEffect(() => {
    loadData().catch(() => {})
  }, [])

  const updateQty = async (itemId, nextQty) => {
    setError(null)
    try {
      const res = await api.patch(`/cart/items/${itemId}/`, { quantity: nextQty })
      setCart(res.data)
    } catch (err) {
      setError({ code: err.response?.data?.code || 'invalid_quantity', detail: err.response?.data?.detail || 'Invalid Quantity.' })
    }
  }

  const removeItem = async (itemId) => {
    const res = await api.delete(`/cart/items/${itemId}/`)
    setCart(res.data)
  }

  const handleSaveAddress = async (e) => {
    e.preventDefault()
    setError(null)
    try {
      const res = await api.post('/addresses/', newAddress)
      setAddresses((prev) => [res.data, ...prev])
      setSelectedAddressId(String(res.data.id))
      setShowNewAddress(false)
      setNewAddress({ line1: '', city: '', postal_code: '', country: 'India' })
    } catch (err) {
      setError({ code: 'invalid_address', detail: err.response?.data?.line1?.[0] || 'Invalid delivery address.' })
    }
  }

  const handleVerifyStockAndCreateOrder = async () => {
    setError(null)
    if (!selectedAddressId) {
      setError({ code: 'invalid_address', detail: 'Invalid Delivery Address: please select or add an address.' })
      return
    }
    try {
      const res = await api.post('/orders/', { address_id: Number(selectedAddressId) })
      setActiveOrder(res.data)
      setStep('payment')
    } catch (err) {
      setError(err.response?.data || { detail: 'Unable to proceed to payment.' })
    }
  }

  const handlePayment = async (outcome) => {
    if (!activeOrder) return
    setError(null)
    try {
      const res = await api.post(`/orders/${activeOrder.id}/pay/`, {
        outcome,
        card_last4: cardLast4,
      })
      setActiveOrder(res.data.order)
      setStep('confirmed')
      loadData()
    } catch (err) {
      const data = err.response?.data
      if (data?.order) setActiveOrder(data.order)
      setError({ code: 'payment_failed', detail: data?.detail || 'Payment failed.' })
    }
  }

  const handleCancelOrder = async () => {
    if (!activeOrder) {
      setStep('cancelled')
      return
    }
    const res = await api.post(`/orders/${activeOrder.id}/cancel/`)
    setActiveOrder(res.data.order)
    setStep('cancelled')
  }

  return (
    <div className="fade-enter mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <nav aria-label="Checkout progress" className="mb-8">
        <ol className="flex flex-wrap items-center gap-3 text-sm font-semibold">
          {[
            { id: 'cart', label: '1. Shopping & Cart' },
            { id: 'checkout', label: '2. Checkout & Stock' },
            { id: 'payment', label: '3. Payment & Order' },
          ].map((s) => (
            <li
              key={s.id}
              aria-current={step === s.id ? 'step' : undefined}
              className={`rounded-full px-4 py-1.5 ${
                step === s.id ? 'bg-[#153326] text-white' : 'border border-[#DFD6C7] bg-white text-[#5C645E]'
              }`}
            >
              {s.label}
            </li>
          ))}
        </ol>
      </nav>

      {error && (
        <div role="alert" className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">{error.detail}</p>
              {error.code === 'insufficient_stock' && (
                <div className="mt-3 flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null)
                      setStep('cart')
                    }}
                    className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#153326] shadow-xs"
                  >
                    Adjust Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null)
                      setStep('cancelled')
                    }}
                    className="rounded-full bg-[#B91C1C] px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    Cancel Checkout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {step === 'cart' && (
        <div className="harvest-card p-6 sm:p-8">
          <h1 className="text-3xl font-bold text-[#153326]">Your Harvest Basket</h1>
          {cart.items.length === 0 ? (
            <div className="py-12 text-center">
              <ShoppingBag className="mx-auto h-10 w-10 text-[#9DB8A6]" aria-hidden="true" />
              <p className="mt-3 text-sm text-[#5C645E]">Your basket is currently empty.</p>
              <Link to="/shop" className="mt-4 inline-block rounded-full bg-[#153326] px-6 py-2.5 text-sm font-semibold text-white">
                Browse Harvest Market
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-6 divide-y divide-[#EFE9DD]">
                {cart.items.map((item) => (
                  <div key={item.id} className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#153326]">{item.product_name}</h2>
                      <p className="text-xs text-[#647067]">
                        ${item.unit_price} each &middot; {item.available_stock} in stock
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <label htmlFor={`qty-${item.id}`} className="text-xs font-medium text-[#5C645E]">
                        Qty
                      </label>
                      <input
                        id={`qty-${item.id}`}
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) => updateQty(item.id, Number(e.target.value))}
                        className="w-20 rounded-xl border border-[#DFD6C7] bg-[#FAF7F2] px-2.5 py-1.5 text-sm"
                      />
                      <span className="w-20 text-right font-bold text-[#153326]">${item.line_total}</span>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.product_name}`}
                        className="rounded-xl p-2 text-[#647067] hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex flex-col items-end justify-between gap-4 border-t border-[#EFE9DD] pt-5 sm:flex-row sm:items-center">
                <p className="font-display text-2xl font-bold text-[#153326]">Subtotal: ${cart.subtotal}</p>
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="rounded-full bg-[#C86D2D] px-6 py-3 text-sm font-semibold text-white hover:bg-[#AE591E]"
                >
                  Proceed to Checkout
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {step === 'checkout' && (
        <div className="harvest-card p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <h1 className="flex items-center gap-2 text-2xl font-bold text-[#153326]">
              <MapPin className="h-5 w-5 text-[#C86D2D]" aria-hidden="true" />
              Select Delivery Address
            </h1>
            <button
              type="button"
              onClick={() => setShowNewAddress((v) => !v)}
              className="text-sm font-semibold text-[#153326] underline"
            >
              {showNewAddress ? 'Close form' : '+ Add New Address'}
            </button>
          </div>

          {showNewAddress && (
            <form onSubmit={handleSaveAddress} className="mt-4 grid gap-3 rounded-2xl border border-[#E7E0D3] bg-[#FAF7F2] p-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="addr-line1" className="block text-xs font-medium text-[#344038]">Street Address</label>
                <input
                  id="addr-line1"
                  type="text"
                  autoComplete="street-address"
                  required
                  value={newAddress.line1}
                  onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="addr-city" className="block text-xs font-medium text-[#344038]">City</label>
                <input
                  id="addr-city"
                  type="text"
                  autoComplete="address-level2"
                  required
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="addr-zip" className="block text-xs font-medium text-[#344038]">Postal Code</label>
                <input
                  id="addr-zip"
                  type="text"
                  autoComplete="postal-code"
                  value={newAddress.postal_code}
                  onChange={(e) => setNewAddress({ ...newAddress, postal_code: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="addr-country" className="block text-xs font-medium text-[#344038]">Country</label>
                <input
                  id="addr-country"
                  type="text"
                  autoComplete="country-name"
                  required
                  value={newAddress.country}
                  onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-end">
                <button type="submit" className="rounded-full bg-[#153326] px-5 py-2 text-sm font-semibold text-white">
                  Save Address
                </button>
              </div>
            </form>
          )}

          <div className="mt-5 space-y-3">
            {addresses.map((addr) => (
              <label
                key={addr.id}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 ${
                  selectedAddressId === String(addr.id)
                    ? 'border-[#153326] bg-[#E6EFE9]/60'
                    : 'border-[#E7E0D3]'
                }`}
              >
                <input
                  type="radio"
                  name="delivery_address"
                  value={addr.id}
                  checked={selectedAddressId === String(addr.id)}
                  onChange={(e) => setSelectedAddressId(e.target.value)}
                  className="mt-1 accent-[#153326]"
                />
                <div className="text-sm">
                  <p className="font-semibold text-[#153326]">{addr.line1}</p>
                  <p className="text-[#5C645E]">
                    {addr.city}, {addr.postal_code} {addr.country}
                  </p>
                </div>
              </label>
            ))}
          </div>

          <div className="mt-6 flex justify-between">
            <button
              type="button"
              onClick={() => setStep('cart')}
              className="rounded-full border border-[#DFD6C7] px-5 py-2.5 text-sm font-medium text-[#344038]"
            >
              Back to Basket
            </button>
            <button
              type="button"
              onClick={handleVerifyStockAndCreateOrder}
              className="rounded-full bg-[#153326] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1F4D3A]"
            >
              Proceed to Payment (${cart.subtotal})
            </button>
          </div>
        </div>
      )}

      {step === 'payment' && activeOrder && (
        <div className="harvest-card p-6 sm:p-8">
          <div className="flex items-center gap-2 text-[#153326]">
            <CreditCard className="h-6 w-6 text-[#C86D2D]" aria-hidden="true" />
            <h1 className="text-2xl font-bold">Payment Gateway (Order #{activeOrder.id})</h1>
          </div>
          <p className="mt-1 text-sm text-[#5C645E]">
            Stock verified. Complete payment of <strong>${activeOrder.total}</strong> to confirm your order.
          </p>

          <div className="mt-5 max-w-sm">
            <label htmlFor="card-last4" className="block text-xs font-medium text-[#344038]">
              Card Last 4 Digits (Sandbox Gateway)
            </label>
            <input
              id="card-last4"
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={cardLast4}
              onChange={(e) => setCardLast4(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handlePayment('success')}
              className="rounded-full bg-[#153326] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1F4D3A]"
            >
              {error?.code === 'payment_failed' ? `Retry Pay $${activeOrder.total}` : `Pay $${activeOrder.total}`}
            </button>
            <button
              type="button"
              onClick={() => handlePayment('fail')}
              className="rounded-full border border-amber-300 bg-amber-50 px-5 py-3 text-sm font-semibold text-amber-900 hover:bg-amber-100"
            >
              Simulate Payment Failed
            </button>
            <button
              type="button"
              onClick={handleCancelOrder}
              className="rounded-full border border-red-200 px-5 py-3 text-sm font-semibold text-red-700 hover:bg-red-50"
            >
              Cancel Order
            </button>
          </div>
        </div>
      )}

      {step === 'confirmed' && activeOrder && (
        <div className="rounded-3xl border border-[#C7D7CC] bg-[#E6EFE9] p-10 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#153326]" aria-hidden="true" />
          <h1 className="mt-3 text-3xl font-bold text-[#153326]">Order Confirmed!</h1>
          <p className="mt-2 text-sm text-[#344038]">
            Order #{activeOrder.id} totaling ${activeOrder.total} has been confirmed and stock updated.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/dashboard" className="rounded-full bg-[#153326] px-6 py-2.5 text-sm font-semibold text-white">
              View Order History
            </Link>
            <Link to="/shop" className="rounded-full border border-[#153326] bg-white px-6 py-2.5 text-sm font-semibold text-[#153326]">
              Continue Shopping
            </Link>
          </div>
        </div>
      )}

      {step === 'cancelled' && (
        <div className="rounded-3xl border border-red-200 bg-red-50 p-10 text-center">
          <XCircle className="mx-auto h-12 w-12 text-red-600" aria-hidden="true" />
          <h1 className="mt-3 text-3xl font-bold text-red-950">Order Cancelled</h1>
          <p className="mt-2 text-sm text-red-800">
            Checkout ended. You can adjust your basket or browse harvests again.
          </p>
          <Link to="/shop" className="mt-6 inline-block rounded-full bg-[#153326] px-6 py-2.5 text-sm font-semibold text-white">
            Return to Harvest Market
          </Link>
        </div>
      )}
    </div>
  )
}
