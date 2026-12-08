import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, Lock, ShieldCheck, Sprout } from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'superadmin@agrimarket.local', pass: 'SuperAdmin#2026' },
  { label: 'Admin', email: 'admin@agrimarket.local', pass: 'AdminPass#2026' },
  { label: 'Farmer', email: 'farmer@agrimarket.local', pass: 'FarmerPass#2026' },
  { label: 'Seller', email: 'seller@agrimarket.local', pass: 'SellerPass#2026' },
  { label: 'Customer', email: 'customer@agrimarket.local', pass: 'CustomerPass#2026' },
  { label: 'Support Staff', email: 'support@agrimarket.local', pass: 'SupportPass#2026' },
]

export default function LoginPage() {
  const { login, sessionExpired } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)
  const [resendMsg, setResendMsg] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setResendMsg('')
    try {
      await login(email, password)
      const dest = location.state?.from || '/dashboard'
      navigate(dest, { replace: true })
    } catch (err) {
      const data = err.response?.data
      setError({
        code: data?.code || 'login_failed',
        detail: data?.detail || 'Unable to sign in. Please check your credentials.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleResendVerification = async () => {
    try {
      const res = await api.post('/auth/resend-verification/', { email })
      setResendMsg(
        res.data.verify_url
          ? `Verification link ready (dev): ${res.data.verify_url}`
          : res.data.message,
      )
    } catch {
      setResendMsg('Could not resend verification email.')
    }
  }

  return (
    <div className="fade-enter mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="harvest-card grid overflow-hidden lg:grid-cols-12">
        <div className="flex flex-col justify-between bg-[#153326] p-8 text-[#FAF7F2] lg:col-span-5">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#E5A952]">
              <Sprout className="h-4 w-4" aria-hidden="true" />
              AgriMarket Access
            </span>
            <h1 className="mt-5 text-3xl font-bold text-white">Welcome back to the harvest.</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#C7D7CC]">
              Sign in to enter your role-appropriate dashboard. Every request is authenticated with
              HttpOnly session cookies, CSRF validation, and server-side RBAC checks.
            </p>
          </div>

          <div className="mt-8 rounded-2xl border border-white/15 bg-white/8 p-4 text-xs text-[#E6EFE9]">
            <p className="flex items-center gap-2 font-semibold text-[#E5A952]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              4-Gate Login Verification
            </p>
            <p className="mt-1.5 leading-relaxed text-[#C7D7CC]">
              Credentials &rarr; Active Status &rarr; Email Verified &rarr; Role Permission Grant.
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-8 lg:col-span-7">
          <div className="flex items-center gap-2 text-[#153326]">
            <Lock className="h-5 w-5 text-[#C86D2D]" aria-hidden="true" />
            <h2 className="text-2xl font-bold">Sign in</h2>
          </div>

          {location.state?.loggedOut && (
            <div role="status" className="mt-4 rounded-xl bg-[#E6EFE9] px-4 py-3 text-sm text-[#153326]">
              Successfully logged out.
            </div>
          )}

          {sessionExpired && (
            <div role="status" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Your session expired. Please sign in again.
            </div>
          )}

          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium">{error.detail}</p>
                  {error.code === 'unverified_email' && email && (
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      className="mt-2 text-xs font-semibold underline hover:text-red-900"
                    >
                      Resend verification email
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {resendMsg && (
            <div role="status" className="mt-3 break-all rounded-xl bg-[#E6EFE9] px-4 py-3 text-xs text-[#153326]">
              {resendMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-[#1C241E]">
                Email address <span aria-hidden="true">*</span>
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3.5 py-2.5"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="block text-sm font-medium text-[#1C241E]">
                  Password <span aria-hidden="true">*</span>
                </label>
                <Link to="/forgot-password" className="text-xs font-semibold text-[#C86D2D] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3.5 py-2.5 pr-12"
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-[#647067] hover:text-[#153326]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#153326] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1F4D3A] disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#5C645E]">
            New to AgriMarket?{' '}
            <Link to="/register" className="font-semibold text-[#C86D2D] hover:underline">
              Create an account
            </Link>
          </p>

          <div className="mt-6 border-t border-[#EFE9DD] pt-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#647067]">
              Quick Demo Role Fill
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email)
                    setPassword(acc.pass)
                  }}
                  className="rounded-xl border border-[#E7E0D3] bg-[#FAF7F2] px-3 py-2 text-left text-xs font-semibold text-[#153326] transition hover:border-[#153326] hover:bg-[#E6EFE9]"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
