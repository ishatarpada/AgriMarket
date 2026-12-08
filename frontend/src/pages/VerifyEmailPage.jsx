import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, MailCheck } from 'lucide-react'
import api from '../api/client'

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const initialToken = searchParams.get('token') || ''
  const [token, setToken] = useState(initialToken)
  const [status, setStatus] = useState({ type: '', text: '' })

  const verify = async (tok) => {
    try {
      const res = await api.post('/auth/verify-email/', { token: tok })
      setStatus({ type: 'success', text: res.data.message })
    } catch (err) {
      setStatus({ type: 'error', text: err.response?.data?.detail || 'Invalid or expired verification link.' })
    }
  }

  useEffect(() => {
    if (initialToken) {
      verify(initialToken)
    }
  }, [initialToken])

  return (
    <div className="fade-enter mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="harvest-card p-6 sm:p-8">
        <div className="flex items-center gap-2 text-[#153326]">
          <MailCheck className="h-6 w-6 text-[#C86D2D]" aria-hidden="true" />
          <h1 className="text-2xl font-bold">Email Verification</h1>
        </div>

        {status.text && (
          <div
            role="status"
            className={`mt-4 flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${
              status.type === 'success' ? 'bg-[#E6EFE9] text-[#153326]' : 'bg-red-50 text-red-700'
            }`}
          >
            {status.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
            <span>{status.text}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault()
            verify(token)
          }}
          className="mt-5 space-y-4"
        >
          <div>
            <label htmlFor="verify-token" className="block text-sm font-medium text-[#1C241E]">
              Verification Token
            </label>
            <input
              id="verify-token"
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-[#153326] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1F4D3A]"
          >
            Verify Email
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link to="/login" className="text-sm font-semibold text-[#C86D2D] hover:underline">
            Return to Sign in
          </Link>
        </div>
      </div>
    </div>
  )
}
