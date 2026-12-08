import { useEffect, useState } from 'react'
import api, { asArray } from '../../api/client'
import { useAuth } from '../../context/AuthContext'

export function SupportModule() {
  const { hasPermission } = useAuth()
  const [tickets, setTickets] = useState([])
  const [form, setForm] = useState({ subject: '', description: '' })
  const [msg, setMsg] = useState('')

  const load = async () => {
    const res = await api.get('/support-tickets/')
    setTickets(asArray(res.data))
  }

  useEffect(() => {
    load().catch(() => {})
  }, [])

  const createTicket = async (e) => {
    e.preventDefault()
    await api.post('/support-tickets/', form)
    setForm({ subject: '', description: '' })
    setMsg('Support ticket submitted.')
    load()
  }

  const updateStatus = async (id, status) => {
    await api.patch(`/support-tickets/${id}/`, { status })
    load()
  }

  return (
    <div className="space-y-6">
      {hasPermission('support.create') && (
        <div className="harvest-card p-6">
          <h2 className="text-xl font-bold text-[#153326]">Open Support Request</h2>
          {msg && <p role="status" className="mt-2 rounded-xl bg-[#E6EFE9] px-3 py-2 text-sm text-[#153326]">{msg}</p>}
          <form onSubmit={createTicket} className="mt-4 space-y-3">
            <input
              type="text"
              placeholder="Ticket subject"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3.5 py-2 text-sm"
            />
            <textarea
              rows={3}
              placeholder="Describe your issue..."
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3.5 py-2 text-sm"
            />
            <button type="submit" className="rounded-full bg-[#153326] px-5 py-2.5 text-sm font-semibold text-white">
              Submit Ticket
            </button>
          </form>
        </div>
      )}

      <div className="harvest-card p-6">
        <h2 className="text-xl font-bold text-[#153326]">Support Tickets ({tickets.length})</h2>
        <div className="mt-4 space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="rounded-2xl border border-[#E7E0D3] bg-[#FAF7F2]/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-[#153326]">#{t.id} &middot; {t.subject}</h3>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#E6EFE9] px-2.5 py-0.5 text-xs font-semibold capitalize text-[#153326]">
                    {t.status.replace('_', ' ')}
                  </span>
                  {hasPermission('support.manage') && (
                    <select
                      aria-label={`Update status for ticket ${t.id}`}
                      value={t.status}
                      onChange={(e) => updateStatus(t.id, e.target.value)}
                      className="rounded-full border border-[#DFD6C7] bg-white px-2.5 py-1 text-xs"
                    >
                      {['open', 'in_progress', 'resolved', 'closed'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
              <p className="mt-1 text-xs text-[#647067]">From: {t.customer_email}</p>
              {t.description && <p className="mt-2 text-sm text-[#4B554E]">{t.description}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function ProfileModule() {
  const { user, refreshUser } = useAuth()
  const [profile, setProfile] = useState({ full_name: user.full_name || '', phone: user.phone || '' })
  const [bankDetails, setBankDetails] = useState([])
  const [bankForm, setBankForm] = useState({ account_holder: '', bank_name: '', account_reference: '' })
  const [notifications, setNotifications] = useState([])
  const [msg, setMsg] = useState('')

  const load = async () => {
    const [bRes, nRes] = await Promise.all([api.get('/bank-details/'), api.get('/notifications/')])
    setBankDetails(asArray(bRes.data))
    setNotifications(asArray(nRes.data))
  }

  useEffect(() => {
    load().catch(() => {})
  }, [])

  const saveProfile = async (e) => {
    e.preventDefault()
    await api.patch('/profile/', profile)
    await refreshUser()
    setMsg('Profile updated.')
  }

  const addBank = async (e) => {
    e.preventDefault()
    await api.post('/bank-details/', bankForm)
    setBankForm({ account_holder: '', bank_name: '', account_reference: '' })
    load()
  }

  const markRead = async (id) => {
    await api.post(`/notifications/${id}/read/`)
    load()
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="harvest-card p-6">
        <h2 className="text-xl font-bold text-[#153326]">Profile &amp; Settings</h2>
        {msg && <p role="status" className="mt-2 rounded-xl bg-[#E6EFE9] px-3 py-2 text-sm text-[#153326]">{msg}</p>}
        <form onSubmit={saveProfile} className="mt-4 space-y-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-[#344038]">Full Name</label>
            <input
              id="prof-name"
              type="text"
              required
              value={profile.full_name}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs font-semibold text-[#344038]">Phone</label>
            <input
              id="prof-phone"
              type="tel"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            />
          </div>
          <button type="submit" className="rounded-full bg-[#153326] px-5 py-2 text-sm font-semibold text-white">
            Save Profile
          </button>
        </form>

        <h3 className="mt-8 text-lg font-bold text-[#153326]">Bank Details</h3>
        <ul className="mt-2 space-y-2 text-sm">
          {bankDetails.map((b) => (
            <li key={b.id} className="rounded-xl border border-[#E7E0D3] bg-[#FAF7F2]/60 px-3 py-2">
              <strong>{b.bank_name}</strong> &middot; {b.account_holder} ({b.account_reference})
            </li>
          ))}
        </ul>
        <form onSubmit={addBank} className="mt-3 grid gap-2">
          <input
            type="text"
            placeholder="Account Holder"
            required
            value={bankForm.account_holder}
            onChange={(e) => setBankForm({ ...bankForm, account_holder: e.target.value })}
            className="rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Bank Name"
            required
            value={bankForm.bank_name}
            onChange={(e) => setBankForm({ ...bankForm, bank_name: e.target.value })}
            className="rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Account Reference"
            required
            value={bankForm.account_reference}
            onChange={(e) => setBankForm({ ...bankForm, account_reference: e.target.value })}
            className="rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-full border border-[#153326] px-4 py-2 text-sm font-semibold text-[#153326]">
            Save Bank Account
          </button>
        </form>
      </div>

      <div className="harvest-card p-6">
        <h2 className="text-xl font-bold text-[#153326]">Notifications ({notifications.length})</h2>
        <div className="mt-4 space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-3.5 text-sm ${
                n.read_at ? 'border-[#E7E0D3] bg-white' : 'border-[#C7D7CC] bg-[#E6EFE9]'
              }`}
            >
              <p className="text-[#1C241E]">{n.message}</p>
              {!n.read_at && (
                <button
                  type="button"
                  onClick={() => markRead(n.id)}
                  className="mt-2 text-xs font-semibold text-[#153326] underline"
                >
                  Mark as read
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
