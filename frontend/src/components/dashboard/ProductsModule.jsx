import { useEffect, useState } from 'react'
import { CheckCircle2, Edit3, PackageSearch, Plus, Trash2 } from 'lucide-react'
import api, { asArray } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import ConfirmDialog from '../ConfirmDialog'

export default function ProductsModule() {
  const { user, hasPermission } = useAuth()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({
    category: '',
    name: '',
    price: '',
    stock_quantity: '10',
    description: '',
    image_url: '',
    is_active: true,
  })
  const [imageFile, setImageFile] = useState(null)
  const [feedback, setFeedback] = useState({ type: '', text: '' })
  const [availabilityResult, setAvailabilityResult] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const isAdmin = ['super_admin', 'admin'].includes(user.primary_role)

  const loadData = async () => {
    const [prodRes, catRes] = await Promise.all([
      api.get('/products/', { params: isAdmin ? {} : { scope: 'mine' } }),
      api.get('/categories/'),
    ])
    const catList = asArray(catRes.data)
    setProducts(asArray(prodRes.data))
    setCategories(catList)
    if (catList.length > 0 && !form.category) {
      setForm((prev) => ({ ...prev, category: String(catList[0].id) }))
    }
  }

  useEffect(() => {
    loadData().catch(() => {})
  }, [])

  const resetForm = () => {
    setEditing(null)
    setImageFile(null)
    setForm({
      category: categories[0]?.id ? String(categories[0].id) : '',
      name: '',
      price: '',
      stock_quantity: '10',
      description: '',
      image_url: '',
      is_active: true,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFeedback({ type: '', text: '' })
    try {
      const payload = {
        category: Number(form.category),
        name: form.name,
        price: form.price,
        stock_quantity: Number(form.stock_quantity),
        description: form.description,
        is_active: form.is_active,
      }
      if (form.image_url.trim()) payload.image_url = form.image_url.trim()

      let productId
      if (editing) {
        const res = await api.patch(`/products/${editing.id}/`, payload)
        productId = res.data.product.id
        setFeedback({ type: 'success', text: res.data.message || 'Changes saved' })
      } else {
        const res = await api.post('/products/', payload)
        productId = res.data.product.id
        setFeedback({ type: 'success', text: res.data.message || 'Changes saved' })
      }

      if (imageFile && productId) {
        const fd = new FormData()
        fd.append('image', imageFile)
        await api.post(`/products/${productId}/images/`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      }

      resetForm()
      await loadData()
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.detail || 'Invalid product information. Correct and resubmit.',
      })
    }
  }

  const handleCheckAvailability = async (productId) => {
    const res = await api.get(`/products/${productId}/availability/`)
    setAvailabilityResult(res.data)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      const res = await api.delete(`/products/${deleteTarget.id}/`)
      setFeedback({ type: 'success', text: res.data.message || 'Changes saved' })
      await loadData()
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.detail || 'Delete failed.' })
    } finally {
      setDeleteTarget(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="harvest-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-bold text-[#153326]">
            <Plus className="h-5 w-5 text-[#C86D2D]" aria-hidden="true" />
            {editing ? `Edit Product: ${editing.name}` : 'Add New Product'}
          </h2>
          {editing && (
            <button type="button" onClick={resetForm} className="text-xs font-semibold text-[#5C645E] underline">
              Cancel edit
            </button>
          )}
        </div>

        {feedback.text && (
          <div
            role="status"
            className={`mt-4 flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${
              feedback.type === 'success' ? 'bg-[#E6EFE9] text-[#153326]' : 'bg-red-50 text-red-700'
            }`}
          >
            {feedback.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
            <span>{feedback.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prod-name" className="block text-xs font-semibold text-[#344038]">Product Name *</label>
            <input
              id="prod-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="prod-cat" className="block text-xs font-semibold text-[#344038]">Assign Category *</label>
            <select
              id="prod-cat"
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prod-price" className="block text-xs font-semibold text-[#344038]">Price ($) *</label>
            <input
              id="prod-price"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="prod-qty" className="block text-xs font-semibold text-[#344038]">Stock Quantity *</label>
            <input
              id="prod-qty"
              type="number"
              min="0"
              required
              value={form.stock_quantity}
              onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="prod-img-url" className="block text-xs font-semibold text-[#344038]">Image URL (optional)</label>
            <input
              id="prod-img-url"
              type="url"
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="prod-img-file" className="block text-xs font-semibold text-[#344038]">Upload Image (.jpg/.png/.webp, &le;5MB)</label>
            <input
              id="prod-img-file"
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-1.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="prod-desc" className="block text-xs font-semibold text-[#344038]">Description</label>
            <textarea
              id="prod-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2 flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-sm text-[#344038]">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="accent-[#153326]"
              />
              Listing Active
            </label>
            <button
              type="submit"
              className="rounded-full bg-[#153326] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1F4D3A]"
            >
              Submit Product Changes
            </button>
          </div>
        </form>
      </div>

      {availabilityResult && (
        <div role="status" className="rounded-2xl border border-[#C7D7CC] bg-[#E6EFE9] px-4 py-3 text-sm text-[#153326]">
          Availability Check — <strong>{availabilityResult.name}</strong>: {availabilityResult.status_label} ({availabilityResult.quantity} units)
        </div>
      )}

      <div className="harvest-card p-6">
        <h2 className="text-xl font-bold text-[#153326]">Managed Products ({products.length})</h2>
        <div tabindex="0" role="region" aria-label="Products table" className="table-wrapper responsive-table mt-4">
          <table className="text-left text-sm">
            <thead className="bg-[#FAF7F2] text-xs uppercase text-[#5C645E]">
              <tr>
                <th className="px-3 py-2.5">Product</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Price</th>
                <th className="px-3 py-2.5">Stock</th>
                <th className="px-3 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE9DD]">
              {products.map((p) => (
                <tr key={p.id}>
                  <th className="px-3 py-3 font-semibold text-[#153326]">{p.name}</th>
                  <td data-label="Category" className="px-3 py-3 text-[#5C645E]">{p.category_name}</td>
                  <td data-label="Price" className="px-3 py-3 font-medium">${p.price}</td>
                  <td data-label="Stock" className="px-3 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.in_stock ? 'bg-[#E6EFE9] text-[#153326]' : 'bg-red-50 text-red-700'}`}>
                      {p.quantity}
                    </span>
                  </td>
                  <td data-label="Actions" className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleCheckAvailability(p.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DFD6C7] px-3 py-1 text-xs font-medium text-[#344038] hover:bg-[#FAF7F2]"
                      >
                        <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
                        Availability
                      </button>
                      {hasPermission('products.edit') && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(p)
                            setForm({
                              category: String(p.category),
                              name: p.name,
                              price: String(p.price),
                              stock_quantity: String(p.quantity),
                              description: p.description || '',
                              image_url: '',
                              is_active: p.is_active,
                            })
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-[#C7D7CC] bg-[#E6EFE9] px-3 py-1 text-xs font-medium text-[#153326]"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                      )}
                      {hasPermission('products.delete') && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete product?"
        message={`Are you sure you want to delete "${deleteTarget?.name || ''}"?`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
