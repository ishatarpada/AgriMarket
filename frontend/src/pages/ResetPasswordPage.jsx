import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api/client'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const [uid, setUid] = useState(searchParams.get('uid') || '')
  const [token, setToken] = useState(searchParams.get('token') || '')
  const [newPassword, setNewPassword] = useState('')
  const [status, setStatus] = useState({ type: '', text: '' })

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const res = await api.post('/auth/reset-password/', { uid, token, new_password: newPassword })
      setStatus({ type: 'success', text: res.data.message })
    } catch (err) {
      setStatus({ type: 'error', text: err.response?.data?.detail || 'Password reset failed.' })
    }
  }

  return (
    <div className="fade-enter mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="harvest-card p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#153326]">Set New Password</h1>

        {status.text && (
          <div
            role="status"
            className={`mt-4 rounded-xl px-4 py-3 text-sm ${
              status.type === 'success' ? 'bg-[#E6EFE9] text-[#153326]' : 'bg-red-50 text-red-700'
            }`}
          >
            <p>{status.text}</p>
            {status.type === 'success' && (
              <Link to="/login" className="mt-2 inline-block font-semibold underline">
                Return to Sign in
              </Link>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="rp-uid" className="block text-sm font-medium text-[#1C241E]">UID</label>
            <input
              id="rp-uid"
              type="text"
              required
              value={uid}
              onChange={(e) => setUid(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="rp-token" className="block text-sm font-medium text-[#1C241E]">Token</label>
            <input
              id="rp-token"
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="rp-pass" className="block text-sm font-medium text-[#1C241E]">New password</label>
            <input
              id="rp-pass"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-[#153326] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1F4D3A]"
          >
            Update Password
          </button>
        </form>
      </div>
    </div>
  )
}
