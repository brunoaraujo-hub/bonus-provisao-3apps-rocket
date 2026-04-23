'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Scenario } from '@/lib/types'
import { Button } from '@/components/ui/button'

export function ScenarioSelector({
  scenarios,
  activeScenarioId,
}: {
  scenarios: Scenario[]
  activeScenarioId: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function selectScenario(id: string) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('scenario', id)
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="flex items-center gap-2 bg-white border rounded-lg p-1 shadow-sm">
      {scenarios.map(s => (
        <Button
          key={s.id}
          size="sm"
          variant={s.id === activeScenarioId ? 'default' : 'ghost'}
          onClick={() => selectScenario(s.id)}
          className="gap-2 text-xs"
          style={
            s.id === activeScenarioId
              ? { backgroundColor: s.color, border: 'none' }
              : {}
          }
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: s.id === activeScenarioId ? 'white' : s.color }}
          />
          {s.name}
        </Button>
      ))}
    </div>
  )
}
