'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Employee, MonthlyPerformance, Scenario } from '@/lib/types'
import { formatCurrency, calculateBonus } from '@/lib/calculations'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { FieldSelect } from '@/components/field-select'
import { toast } from 'sonner'
import { CalendarCheck, Save, Info } from 'lucide-react'

const SIM_NAO = [
  { value: '100', label: 'Sim — resultado satisfatório' },
  { value: '0',   label: 'Não — resultado insatisfatório' },
]

type Props = {
  employees: Employee[]
  performances: MonthlyPerformance[]
  year: number
  activeScenario: Scenario | null
}

export function EvaluationForm({ employees, performances, year, activeScenario }: Props) {
  const router = useRouter()
  const supabase = createClient()

  // July: binary (satisfatório ou não)
  const [julyValues, setJulyValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    employees.forEach(emp => {
      const perf = performances.find(p => p.employee_id === emp.id && p.month === 7 && p.year === year)
      init[emp.id] = perf ? String(perf.individual_performance_percentage) : ''
    })
    return init
  })

  // January: score 0–100
  const [janValues, setJanValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    employees.forEach(emp => {
      const perf = performances.find(p => p.employee_id === emp.id && p.month === 1 && p.year === year + 1)
      init[emp.id] = perf ? String(perf.individual_performance_percentage) : ''
    })
    return init
  })

  const [savingJuly, setSavingJuly] = useState(false)
  const [savingJan, setSavingJan] = useState(false)

  async function saveEvaluation(
    values: Record<string, string>,
    month: number,
    evalYear: number,
    setSaving: (v: boolean) => void,
    label: string
  ) {
    setSaving(true)
    const upserts = employees
      .filter(emp => values[emp.id] !== '' && emp.individual_bonus_months > 0)
      .map(emp => ({
        employee_id: emp.id,
        year: evalYear,
        month,
        individual_performance_percentage: parseFloat(values[emp.id]) || 0,
        updated_at: new Date().toISOString(),
      }))

    if (upserts.length === 0) {
      toast.info('Nenhum valor para salvar')
      setSaving(false)
      return
    }

    const { error } = await supabase
      .from('monthly_performances')
      .upsert(upserts, { onConflict: 'employee_id,year,month' })

    setSaving(false)
    if (error) { toast.error(error.message); return }
    toast.success(`Avaliação de ${label} salva!`)
    router.refresh()
  }

  // Employees with individual bonus (Rocket = 0)
  const eligible = employees.filter(e => e.individual_bonus_months > 0)
  const noIndividual = employees.filter(e => e.individual_bonus_months === 0)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* ── JULHO ── */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarCheck className="h-5 w-5 text-amber-500" />
            Avaliação de Julho — Intermediária
          </CardTitle>
          <CardDescription>
            Determina elegibilidade para antecipação de agosto (50% do bônus individual)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {eligible.length === 0 && (
            <p className="text-sm text-gray-400 py-4 text-center">Nenhum funcionário com bônus individual.</p>
          )}
          {eligible.map(emp => {
            const company = (emp.company as { name: string } | undefined)?.name
            return (
              <div key={emp.id} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{emp.name}</p>
                  <p className="text-xs text-gray-400">{company}</p>
                </div>
                <div className="w-52 flex-shrink-0">
                  <FieldSelect
                    value={julyValues[emp.id] ?? ''}
                    options={SIM_NAO}
                    onChange={v => setJulyValues(prev => ({ ...prev, [emp.id]: v }))}
                    placeholder="Não avaliado"
                  />
                </div>
                {activeScenario && julyValues[emp.id] === '100' && (
                  <Badge variant="secondary" className="text-xs text-amber-700 bg-amber-50 flex-shrink-0">
                    {formatCurrency(
                      emp.individual_bonus_months * emp.monthly_salary * 0.5
                    )} ago.
                  </Badge>
                )}
              </div>
            )
          })}
          {noIndividual.length > 0 && (
            <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
              <Info className="h-3 w-3" />
              {noIndividual.map(e => e.name).join(', ')} — sem bônus individual (Rocket)
            </p>
          )}
          <Button
            className="w-full mt-4"
            onClick={() => saveEvaluation(julyValues, 7, year, setSavingJuly, 'Julho')}
            disabled={savingJuly}
          >
            <Save className="h-4 w-4 mr-2" />
            {savingJuly ? 'Salvando...' : 'Salvar Avaliação de Julho'}
          </Button>
        </CardContent>
      </Card>

      {/* ── JANEIRO (ano seguinte) ── */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarCheck className="h-5 w-5 text-green-500" />
            Avaliação de Janeiro {year + 1} — Final
          </CardTitle>
          <CardDescription>
            Score 0–100% · Determina os outros 50% do bônus individual (pagamento em fevereiro/{year + 1})
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {eligible.length === 0 && (
            <p className="text-sm text-gray-400 py-4 text-center">Nenhum funcionário com bônus individual.</p>
          )}
          {eligible.map(emp => {
            const company = (emp.company as { name: string } | undefined)?.name
            const score = parseFloat(janValues[emp.id]) || 0
            const janBonus = emp.individual_bonus_months * emp.monthly_salary * 0.5 * (score / 100)
            return (
              <div key={emp.id} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{emp.name}</p>
                  <p className="text-xs text-gray-400">{company}</p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    placeholder="—"
                    className="h-8 w-20 text-center"
                    value={janValues[emp.id]}
                    onChange={e => setJanValues(prev => ({ ...prev, [emp.id]: e.target.value }))}
                  />
                  <span className="text-gray-400 text-xs">%</span>
                </div>
                {janValues[emp.id] !== '' && (
                  <Badge variant="secondary" className="text-xs text-green-700 bg-green-50 flex-shrink-0">
                    {formatCurrency(janBonus)}
                  </Badge>
                )}
              </div>
            )
          })}
          {noIndividual.length > 0 && (
            <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
              <Info className="h-3 w-3" />
              {noIndividual.map(e => e.name).join(', ')} — sem bônus individual
            </p>
          )}
          <Button
            className="w-full mt-4"
            onClick={() => saveEvaluation(janValues, 1, year + 1, setSavingJan, `Janeiro ${year + 1}`)}
            disabled={savingJan}
          >
            <Save className="h-4 w-4 mr-2" />
            {savingJan ? 'Salvando...' : `Salvar Avaliação de Janeiro ${year + 1}`}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
