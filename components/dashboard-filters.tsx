'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import type { Company, Scenario } from '@/lib/types'

export function DashboardFilters({
  companies,
  scenarios,
  companyFilter,
  companyScenarioIds,
}: {
  companies: Company[]
  scenarios: Scenario[]
  companyFilter: string
  companyScenarioIds: Record<string, string>
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function update(updates: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString())
    Object.entries(updates).forEach(([k, v]) => params.set(k, v))
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="flex flex-col gap-2 items-start">
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-400 w-20 text-right shrink-0">Empresa</span>
        <div className="flex rounded-lg border overflow-hidden text-xs">
          <button
            onClick={() => update({ company: 'all' })}
            className={`px-3 py-1.5 transition-colors ${companyFilter === 'all' ? 'bg-slate-900 text-white' : 'hover:bg-gray-50'}`}
          >
            Todas
          </button>
          {companies.map(c => (
            <button
              key={c.id}
              onClick={() => update({ company: c.id })}
              className={`px-3 py-1.5 border-l transition-colors ${companyFilter === c.id ? 'bg-slate-900 text-white' : 'hover:bg-gray-50'}`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>
      {companies.map((company, i) => (
        <div key={company.id} className="flex items-center gap-2">
          <span className="text-xs text-gray-400 w-20 text-right shrink-0">{company.name}</span>
          <div className="flex rounded-lg border overflow-hidden text-xs">
            {scenarios.map(s => (
              <button
                key={s.id}
                onClick={() => update({ [`sc_${i}`]: s.id })}
                className={`px-3 py-1.5 border-l first:border-l-0 transition-colors ${
                  companyScenarioIds[company.id] === s.id ? 'text-white' : 'hover:bg-gray-50'
                }`}
                style={companyScenarioIds[company.id] === s.id ? { backgroundColor: s.color } : {}}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
