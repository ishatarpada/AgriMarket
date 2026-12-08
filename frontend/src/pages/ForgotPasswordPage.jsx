import { useState } from 'react'
import { Link } from 'react-router-dom'
import { KeyRound } from 'lucide-react'
import api from '../api/client'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [result, setResult] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const res = await api.post('/auth/forgot-password/', { email })
    setResult(res.data)
  }

  return (
    <div className="fade-enter mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="harvest-card p-6 sm:p-8">
        <div className="flex items-center gap-2 text-[#153326]">
          <KeyRound className="h-5 w-5 text-[#C86D2D]" aria-hidden="true" />
          <h1 className="text-2xl font-bold">Forgot Password</h1>
        </div>
        <p className="mt-1 text-sm text-[#5C645E]">Enter your email to request a password reset link.</p>

        {result && (
          <div role="status" className="mt-4 rounded-xl bg-[#E6EFE9] p-4 text-sm text-[#153326]">
            <p>{result.message}</p>
            {result.uid && result.token && (
              <Link
                to={`/reset-password?uid=${encodeURIComponent(result.uid)}&token=${encodeURIComponent(result.token)}`}
                className="mt-2 inline-block font-semibold underline"
              >
                Open Reset Password Link (dev)
              </Link>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="fp-email" className="block text-sm font-medium text-[#1C241E]">
              Email address
            </label>
            <input
              id="fp-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3.5 py-2.5"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-[#153326] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1F4D3A]"
          >
            Request reset
          </button>
        </form>
      </div>
    </div>
  )
}
