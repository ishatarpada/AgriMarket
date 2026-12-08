import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Eye, EyeOff, Sprout, UserPlus } from 'lucide-react'
import api from '../api/client'

export default function RegisterPage() {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role: 'customer',
    password: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const res = await api.post('/auth/register/', form)
      setResult(res.data)
    } catch (err) {
      const data = err.response?.data
      if (data?.email) setError(data.email[0])
      else if (data?.password) setError(data.password[0])
      else setError(data?.detail || 'Registration failed. Please check your details.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fade-enter mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="harvest-card grid overflow-hidden lg:grid-cols-12">
        <div className="flex flex-col justify-between bg-[#153326] p-8 text-[#FAF7F2] lg:col-span-5">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#E5A952]">
              <Sprout className="h-4 w-4" aria-hidden="true" />
              Join the Harvest
            </span>
            <h1 className="mt-5 text-3xl font-bold text-white">Grow, sell, or shop locally.</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#C7D7CC]">
              Choose your role to get started. After registration, verify your email address to
              activate your dashboard and protected operations.
            </p>
          </div>
          <p className="mt-8 text-xs text-[#9DB8A6]">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#E5A952] underline">
              Sign in here
            </Link>
          </p>
        </div>

        <div className="p-6 sm:p-8 lg:col-span-7">
          <div className="flex items-center gap-2 text-[#153326]">
            <UserPlus className="h-5 w-5 text-[#C86D2D]" aria-hidden="true" />
            <h2 className="text-2xl font-bold">Create account</h2>
          </div>

          {result ? (
            <div className="mt-6 space-y-4 rounded-2xl border border-[#C7D7CC] bg-[#E6EFE9] p-5 text-sm text-[#153326]">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">{result.message}</p>
                  {result.verification_token && (
                    <p className="mt-2 text-xs">
                      Dev verification link:{' '}
                      <Link
                        to={`/verify-email?token=${encodeURIComponent(result.verification_token)}`}
                        className="font-semibold underline"
                      >
                        Verify Email Now
                      </Link>
                    </p>
                  )}
                </div>
              </div>
              <Link
                to="/login"
                className="block rounded-full bg-[#153326] px-4 py-2.5 text-center font-semibold text-white"
              >
                Return to Sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {error && (
                <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="reg-name" className="block text-sm font-medium text-[#1C241E]">
                  Full name <span aria-hidden="true">*</span>
                </label>
                <input
                  id="reg-name"
                  name="full_name"
                  type="text"
                  autoComplete="name"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3.5 py-2.5"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-email" className="block text-sm font-medium text-[#1C241E]">
                    Email address <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    spellCheck={false}
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3.5 py-2.5"
                  />
                </div>

                <div>
                  <label htmlFor="reg-phone" className="block text-sm font-medium text-[#1C241E]">
                    Phone number
                  </label>
                  <input
                    id="reg-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3.5 py-2.5"
                  />
                </div>
              </div>

              <fieldset>
                <legend className="text-sm font-medium text-[#1C241E]">Account Role</legend>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {[
                    { value: 'customer', label: 'Customer' },
                    { value: 'farmer', label: 'Farmer' },
                    { value: 'seller', label: 'Seller' },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                        form.role === opt.value
                          ? 'border-[#153326] bg-[#E6EFE9] text-[#153326]'
                          : 'border-[#DFD6C7] text-[#5C645E]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={opt.value}
                        checked={form.role === opt.value}
                        onChange={(e) => setForm({ ...form, role: e.target.value })}
                        className="accent-[#153326]"
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor="reg-password" className="block text-sm font-medium text-[#1C241E]">
                  Password <span aria-hidden="true">*</span>
                </label>
                <p id="reg-pw-rules" className="mt-0.5 text-xs text-[#647067]">
                  At least 8 characters. Mix letters, numbers, and symbols.
                </p>
                <div className="relative mt-1.5">
                  <input
                    id="reg-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    aria-describedby="reg-pw-rules"
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/60 px-3.5 py-2.5 pr-12"
                  />
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-[#647067]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-[#C86D2D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#AE591E] disabled:opacity-60"
              >
                {submitting ? 'Creating account...' : 'Create account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
