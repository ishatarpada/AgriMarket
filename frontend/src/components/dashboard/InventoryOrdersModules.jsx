import { useEffect, useState } from 'react'
import api, { asArray } from '../../api/client'
import { useAuth } from '../../context/AuthContext'

export function InventoryModule() {
  const [items, setItems] = useState([])
  const [drafts, setDrafts] = useState({})
  const [msg, setMsg] = useState('')

  const load = async () => {
    const res = await api.get('/inventory/')
    const list = asArray(res.data)
    setItems(list)
    const map = {}
    list.forEach((it) => {
      map[it.product_id] = String(it.quantity)
    })
    setDrafts(map)
  }

  useEffect(() => {
    load().catch(() => {})
  }, [])

  const saveStock = async (productId) => {
    setMsg('')
    try {
      await api.patch(`/inventory/${productId}/`, { quantity: Number(drafts[productId]) })
      setMsg('Inventory updated successfully.')
      load()
    } catch (err) {
      setMsg(err.response?.data?.quantity?.[0] || err.response?.data?.detail || 'Update failed.')
    }
  }

  return (
    <div className="harvest-card p-6">
      <h2 className="text-xl font-bold text-[#153326]">Inventory Management</h2>
      {msg && <p role="status" className="mt-3 rounded-xl bg-[#E6EFE9] px-4 py-2 text-sm text-[#153326]">{msg}</p>}
      <div tabindex="0" role="region" aria-label="Inventory table" className="table-wrapper responsive-table mt-4">
        <table className="text-left text-sm">
          <thead className="bg-[#FAF7F2] text-xs uppercase text-[#5C645E]">
            <tr>
              <th className="px-3 py-2.5">Product</th>
              <th className="px-3 py-2.5">Category</th>
              <th className="px-3 py-2.5">Quantity</th>
              <th className="px-3 py-2.5">Save</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE9DD]">
            {items.map((item) => (
              <tr key={item.id}>
                <th className="px-3 py-3 font-semibold text-[#153326]">{item.product_name}</th>
                <td data-label="Category" className="px-3 py-3 text-[#5C645E]">{item.category_name}</td>
                <td data-label="Quantity" className="px-3 py-3">
                  <input
                    type="number"
                    min="0"
                    aria-label={`Quantity for ${item.product_name}`}
                    value={drafts[item.product_id] ?? item.quantity}
                    onChange={(e) => setDrafts({ ...drafts, [item.product_id]: e.target.value })}
                    className="w-24 rounded-xl border border-[#DFD6C7] bg-[#FAF7F2] px-2.5 py-1 text-sm"
                  />
                </td>
                <td data-label="Save" className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => saveStock(item.product_id)}
                    className="rounded-full bg-[#153326] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1F4D3A]"
                  >
                    Update Stock
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function OrdersModule() {
  const { hasPermission } = useAuth()
  const [orders, setOrders] = useState([])
  const [msg, setMsg] = useState('')

  const load = async () => {
    const res = await api.get('/orders/')
    setOrders(asArray(res.data))
  }

  useEffect(() => {
    load().catch(() => {})
  }, [])

  const updateStatus = async (orderId, nextStatus) => {
    await api.patch(`/orders/${orderId}/`, { status: nextStatus })
    setMsg(`Order #${orderId} updated to ${nextStatus}.`)
    load()
  }

  const cancelOrder = async (orderId) => {
    await api.post(`/orders/${orderId}/cancel/`)
    setMsg(`Order #${orderId} cancelled.`)
    load()
  }

  return (
    <div className="harvest-card p-6">
      <h2 className="text-xl font-bold text-[#153326]">Orders &amp; History</h2>
      {msg && <p role="status" className="mt-3 rounded-xl bg-[#E6EFE9] px-4 py-2 text-sm text-[#153326]">{msg}</p>}
      <div className="mt-4 space-y-4">
        {orders.length === 0 ? (
          <p className="text-sm text-[#647067]">No orders found in your scope.</p>
        ) : (
          orders.map((order) => (
            <div key={order.id} className="rounded-2xl border border-[#E7E0D3] bg-[#FAF7F2]/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-display text-lg font-bold text-[#153326]">Order #{order.id}</span>
                  <span className="ml-2 text-xs text-[#647067]">{order.customer_email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-[#E6EFE9] px-3 py-0.5 text-xs font-semibold capitalize text-[#153326]">
                    {order.status}
                  </span>
                  <span className="font-bold text-[#C86D2D]">${order.total}</span>
                </div>
              </div>

              <ul className="mt-2 space-y-1 text-xs text-[#4B554E]">
                {order.items.map((item) => (
                  <li key={item.id}>
                    {item.quantity} &times; {item.product_name} (${item.unit_price})
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E0D3] pt-3 text-xs">
                <span className="text-[#647067]">
                  Ship to: {order.delivery_address?.line1}, {order.delivery_address?.city}
                </span>
                <div className="flex gap-2">
                  {hasPermission('orders.manage') && order.status !== 'cancelled' && (
                    <select
                      aria-label={`Status for order ${order.id}`}
                      value={order.status}
                      onChange={(e) => updateStatus(order.id, e.target.value)}
                      className="rounded-full border border-[#DFD6C7] bg-white px-3 py-1 text-xs"
                    >
                      {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  )}
                  {order.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => cancelOrder(order.id)}
                      className="rounded-full border border-red-200 px-3 py-1 font-semibold text-red-700 hover:bg-red-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
