import { useEffect, useState } from 'react'
import { CheckCircle2, Mail, MessageSquare } from 'lucide-react'
import api, { asArray } from '../api/client'

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const [status, setStatus] = useState({ type: '', text: '' })
  const [submitting, setSubmitting] = useState(false)
  const [faqs, setFaqs] = useState([])

  useEffect(() => {
    api.get('/faqs/').then((res) => setFaqs(asArray(res.data))).catch(() => {})
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setStatus({ type: '', text: '' })
    try {
      const res = await api.post('/contact/', form)
      setStatus({ type: 'success', text: res.data.message })
      setForm({ name: '', email: '', subject: '', message: '' })
    } catch (err) {
      setStatus({
        type: 'error',
        text: err.response?.data?.detail || 'Please complete all fields accurately.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fade-enter mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2">
      <div>
        <span className="text-xs font-bold tracking-wider text-[#C86D2D] uppercase">Get in Touch</span>
        <h1 className="mt-2 text-4xl font-bold text-[#153326]">Contact Us</h1>
        <p className="mt-2 text-sm text-[#5C645E]">
          Questions about orders, farmer onboarding, or support tickets? Reach out directly.
        </p>

        <form onSubmit={handleSubmit} className="harvest-card mt-6 space-y-5 p-6 sm:p-7">
          {status.text && (
            <div
              role="status"
              aria-live="polite"
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${
                status.type === 'success' ? 'bg-[#E6EFE9] text-[#153326]' : 'bg-red-50 text-red-700'
              }`}
            >
              {status.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
              <span>{status.text}</span>
            </div>
          )}

          <div>
            <label htmlFor="contact-name" className="block text-sm font-medium text-[#1C241E]">
              Full name <span aria-hidden="true">*</span>
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/50 px-3.5 py-2.5"
            />
          </div>

          <div>
            <label htmlFor="contact-email" className="block text-sm font-medium text-[#1C241E]">
              Email address <span aria-hidden="true">*</span>
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/50 px-3.5 py-2.5"
            />
          </div>

          <div>
            <label htmlFor="contact-subject" className="block text-sm font-medium text-[#1C241E]">
              Subject <span aria-hidden="true">*</span>
            </label>
            <input
              id="contact-subject"
              name="subject"
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/50 px-3.5 py-2.5"
            />
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-sm font-medium text-[#1C241E]">
              Message <span aria-hidden="true">*</span>
            </label>
            <textarea
              id="contact-message"
              name="message"
              rows={4}
              required
              minLength={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2]/50 px-3.5 py-2.5"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#153326] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1F4D3A] disabled:opacity-60"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>

      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold text-[#153326]">
          <MessageSquare className="h-5 w-5 text-[#C86D2D]" aria-hidden="true" />
          Knowledge Base &amp; FAQs
        </h2>
        <div className="mt-5 space-y-4">
          {faqs.map((faq) => (
            <div key={faq.id} className="harvest-card p-5">
              <h3 className="font-semibold text-[#153326]">{faq.question}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5C645E]">{faq.answer}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
