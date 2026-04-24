'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import type { Company, Scenario } from '@/lib/types'

export function CompanyFilter({
  companies,
  companyFilter,
}: {
  companies: Company[]
  companyFilter: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function update(value: string) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('company', value)
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="flex rounded-lg border overflow-hidden text-sm shadow-sm">
      <button
        onClick={() => update('all')}
        className={`px-4 py-2 transition-colors font-medium ${companyFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-white hover:bg-gray-50'}`}
      >
        Todas
      </button>
      {companies.map(c => (
        <button
          key={c.id}
          onClick={() => update(c.id)}
          className={`px-4 py-2 border-l transition-colors font-medium ${companyFilter === c.id ? 'bg-slate-900 text-white' : 'bg-white hover:bg-gray-50'}`}
        >
          {c.name}
        </button>
      ))}
    </div>
  )
}

export function ScenarioSelectors({
  companies,
  scenarios,
  companyScenarioIds,
}: {
  companies: Company[]
  scenarios: Scenario[]
  companyScenarioIds: Record<string, string>
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function update(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString())
    params.set(key, value)
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="space-y-3">
      {companies.map((company, i) => {
        const selectedId = companyScenarioIds[company.id]
        const selected = scenarios.find(s => s.id === selectedId)
        return (
          <div key={company.id} className="flex items-center gap-4 flex-wrap">
            <div className="w-20 text-right shrink-0">
              <span className="text-sm font-medium text-gray-700">{company.name}</span>
              {selected && (
                <p className="text-xs text-gray-400">{selected.name}</p>
              )}
            </div>
            <div className="flex rounded-lg border overflow-hidden text-xs">
              {scenarios.map(s => (
                <button
                  key={s.id}
                  onClick={() => update(`sc_${i}`, s.id)}
                  className={`px-3 py-2 border-l first:border-l-0 transition-colors whitespace-nowrap ${
                    selectedId === s.id ? 'text-white font-medium' : 'bg-white hover:bg-gray-50 text-gray-600'
                  }`}
                  style={selectedId === s.id ? { backgroundColor: s.color } : {}}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
