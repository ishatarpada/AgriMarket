import { Shield, Sprout, Users } from 'lucide-react'

export default function AboutPage() {
  return (
    <div className="fade-enter mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <span className="text-xs font-bold tracking-wider text-[#C86D2D] uppercase">Our Story</span>
      <h1 className="mt-2 text-4xl font-bold text-[#153326]">Cultivating trust from soil to doorstep.</h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4B554E]">
        AgriMarket unites growers, rural merchants, customers, and support specialists in a transparent
        commerce architecture powered by React, Django REST Framework, and MySQL.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <div className="harvest-card p-6">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6EFE9] text-[#153326]">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-[#153326]">Direct Farm Sourcing</h2>
          <p className="mt-2 text-sm text-[#5C645E]">
            Farmers manage harvests, pricing, and verified photography without losing control of their stock.
          </p>
        </div>
        <div className="harvest-card p-6">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#9A3412]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-[#153326]">Role-Scoped Workflows</h2>
          <p className="mt-2 text-sm text-[#5C645E]">
            Six tailored dashboards ensure every participant sees only the modules and records meant for them.
          </p>
        </div>
        <div className="harvest-card p-6">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6EFE9] text-[#153326]">
            <Shield className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-[#153326]">ACID &amp; RBAC Integrity</h2>
          <p className="mt-2 text-sm text-[#5C645E]">
            Every mutation passes session authentication, CSRF verification, and atomic MySQL inventory locks.
          </p>
        </div>
      </div>
    </div>
  )
}
