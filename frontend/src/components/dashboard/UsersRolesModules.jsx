import { useEffect, useState } from 'react'
import api, { asArray } from '../../api/client'
import { useAuth } from '../../context/AuthContext'

export function UsersModule({ customersOnly = false }) {
  const { user, hasPermission } = useAuth()
  const [users, setUsers] = useState([])
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '', role: 'customer' })
  const [msg, setMsg] = useState('')

  const load = async () => {
    const res = await api.get('/users/')
    setUsers(asArray(res.data))
  }

  useEffect(() => {
    load().catch(() => {})
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setMsg('')
    try {
      await api.post('/users/', form)
      setForm({ full_name: '', email: '', phone: '', password: '', role: 'customer' })
      setMsg('User created.')
      load()
    } catch (err) {
      setMsg(err.response?.data?.detail || 'Failed to create user.')
    }
  }

  const toggleActive = async (target) => {
    await api.patch(`/users/${target.id}/`, { is_active: !target.is_active })
    load()
  }

  const assignableRoles =
    user.primary_role === 'super_admin'
      ? ['super_admin', 'admin', 'farmer', 'seller', 'customer', 'support_staff']
      : ['admin', 'farmer', 'seller', 'customer', 'support_staff']

  return (
    <div className="space-y-6">
      {!customersOnly && hasPermission('users.manage') && (
        <div className="harvest-card p-6">
          <h2 className="text-xl font-bold text-[#153326]">Create User Account</h2>
          {msg && <p role="status" className="mt-2 rounded-xl bg-[#E6EFE9] px-3 py-2 text-sm text-[#153326]">{msg}</p>}
          <form onSubmit={handleCreate} className="mt-4 grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Full name"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            />
            <input
              type="email"
              placeholder="Email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            />
            <input
              type="password"
              placeholder="Password (8+ chars)"
              minLength={8}
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            />
            <input
              type="tel"
              placeholder="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            />
            <select
              aria-label="User role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            >
              {assignableRoles.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <button type="submit" className="rounded-full bg-[#153326] px-5 py-2 text-sm font-semibold text-white">
              Add User
            </button>
          </form>
        </div>
      )}

      <div className="harvest-card p-6">
        <h2 className="text-xl font-bold text-[#153326]">
          {customersOnly ? 'Customer Directory' : 'User Accounts'} ({users.length})
        </h2>
        <div tabindex="0" role="region" aria-label="Users table" className="table-wrapper responsive-table mt-4">
          <table className="text-left text-sm">
            <thead className="bg-[#FAF7F2] text-xs uppercase text-[#5C645E]">
              <tr>
                <th className="px-3 py-2.5">Name</th>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">Role</th>
                <th className="px-3 py-2.5">Status</th>
                {!customersOnly && hasPermission('users.manage') && <th className="px-3 py-2.5">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE9DD]">
              {users.map((u) => (
                <tr key={u.id}>
                  <th className="px-3 py-3 font-semibold text-[#153326]">{u.full_name}</th>
                  <td data-label="Email" className="px-3 py-3 text-[#5C645E]">{u.email}</td>
                  <td data-label="Role" className="px-3 py-3 capitalize">{u.primary_role.replace('_', ' ')}</td>
                  <td data-label="Status" className="px-3 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.is_active ? 'bg-[#E6EFE9] text-[#153326]' : 'bg-red-50 text-red-700'}`}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  {!customersOnly && hasPermission('users.manage') && (
                    <td data-label="Action" className="px-3 py-3">
                      {u.id !== user.id && (
                        <button
                          type="button"
                          onClick={() => toggleActive(u)}
                          className="rounded-full border border-[#DFD6C7] px-3 py-1 text-xs font-medium text-[#344038] hover:bg-[#FAF7F2]"
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export function RolesPolicyModule() {
  const [roles, setRoles] = useState([])
  const [permissions, setPermissions] = useState([])
  const [msg, setMsg] = useState('')

  const load = async () => {
    const [rRes, pRes] = await Promise.all([api.get('/roles/'), api.get('/permissions/')])
    setRoles(asArray(rRes.data))
    setPermissions(asArray(pRes.data))
  }

  useEffect(() => {
    load().catch(() => {})
  }, [])

  const togglePermission = async (role, permId) => {
    const current = role.permissions.map((p) => p.id)
    const next = current.includes(permId)
      ? current.filter((id) => id !== permId)
      : [...current, permId]
    await api.put(`/roles/${role.id}/`, { permission_ids: next })
    setMsg(`Updated permissions for ${role.name}.`)
    load()
  }

  return (
    <div className="harvest-card p-6">
      <h2 className="text-xl font-bold text-[#153326]">Role &amp; Policy Administration (Super Admin)</h2>
      <p className="mt-1 text-xs text-[#5C645E]">
        Server-side RBAC grants enforced on every Django REST API endpoint.
      </p>
      {msg && <p role="status" className="mt-3 rounded-xl bg-[#E6EFE9] px-4 py-2 text-sm text-[#153326]">{msg}</p>}
      <div className="mt-5 space-y-5">
        {roles.map((role) => {
          const granted = new Set(role.permissions.map((p) => p.id))
          return (
            <div key={role.id} className="rounded-2xl border border-[#E7E0D3] bg-[#FAF7F2]/50 p-4">
              <h3 className="font-display text-lg font-bold capitalize text-[#153326]">{role.name.replace('_', ' ')}</h3>
              <p className="text-xs text-[#647067]">{role.description}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {permissions.map((perm) => (
                  <label
                    key={perm.id}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                      granted.has(perm.id)
                        ? 'border-[#153326] bg-[#E6EFE9] text-[#153326]'
                        : 'border-[#DFD6C7] bg-white text-[#5C645E]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={granted.has(perm.id)}
                      onChange={() => togglePermission(role, perm.id)}
                      className="accent-[#153326]"
                    />
                    {perm.code}
                  </label>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
