'use client'

import { useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Employee, MonthlyPerformance, Scenario } from '@/lib/types'
import { MONTHS, formatCurrency, calculateBonus } from '@/lib/calculations'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { ChevronLeft, ChevronRight, Save } from 'lucide-react'

type Props = {
  employees: Employee[]
  performances: MonthlyPerformance[]
  monthPerformances: MonthlyPerformance[]
  year: number
  month: number
  currentYear: number
  currentMonth: number
  activeScenario: Scenario | null
}

export function PerformanceTable({
  employees,
  performances,
  monthPerformances,
  year,
  month,
  currentYear,
  currentMonth,
  activeScenario,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const supabase = createClient()

  const [saving, setSaving] = useState(false)
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    employees.forEach(emp => {
      const perf = monthPerformances.find(p => p.employee_id === emp.id)
      init[emp.id] = perf ? String(perf.individual_performance_percentage) : ''
    })
    return init
  })

  function navigate(newYear: number, newMonth: number) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('year', String(newYear))
    params.set('month', String(newMonth))
    router.push(`${pathname}?${params.toString()}`)
  }

  function prevMonth() {
    if (month === 1) navigate(year - 1, 12)
    else navigate(year, month - 1)
  }

  function nextMonth() {
    if (month === 12) navigate(year + 1, 1)
    else navigate(year, month + 1)
  }

  async function handleSave() {
    setSaving(true)
    const upserts = employees
      .filter(emp => values[emp.id] !== '')
      .map(emp => ({
        employee_id: emp.id,
        year,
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
    toast.success(`Desempenho de ${MONTHS[month - 1]}/${year} salvo!`)
    router.refresh()
  }

  const isFuture = year > currentYear || (year === currentYear && month > currentMonth)

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" onClick={prevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-lg min-w-40 text-center">
              {MONTHS[month - 1]} {year}
              {month === currentMonth && year === currentYear && (
                <Badge className="ml-2 text-xs" variant="secondary">Mês atual</Badge>
              )}
            </CardTitle>
            <Button variant="outline" size="sm" onClick={nextMonth} disabled={isFuture}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <Button onClick={handleSave} disabled={saving || isFuture}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Salvando...' : 'Salvar Mês'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isFuture ? (
          <p className="text-center text-gray-400 py-8">Não é possível registrar desempenho futuro.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 pr-4 font-medium text-gray-500">Funcionário</th>
                <th className="text-left py-3 pr-4 font-medium text-gray-500">Empresa</th>
                <th className="text-right py-3 pr-4 font-medium text-gray-500">Salário</th>
                <th className="text-center py-3 pr-4 font-medium text-gray-500 w-40">
                  Desempenho Individual (%)
                </th>
                {activeScenario && (
                  <th className="text-right py-3 font-medium text-gray-500">Provisão Mensal</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y">
              {employees.map(emp => {
                const perf = parseFloat(values[emp.id]) || 0
                const tempPerf: MonthlyPerformance = {
                  id: 'temp',
                  employee_id: emp.id,
                  year,
                  month,
                  individual_performance_percentage: perf,
                  notes: null,
                  created_at: '',
                  updated_at: '',
                }
                const allWithCurrent = [
                  ...performances.filter(p => p.employee_id !== emp.id || p.month !== month),
                  tempPerf,
                ]
                const calc = activeScenario
                  ? calculateBonus(emp, activeScenario, allWithCurrent, month)
                  : null

                return (
                  <tr key={emp.id} className="hover:bg-gray-50">
                    <td className="py-3 pr-4 font-medium">{emp.name}</td>
                    <td className="py-3 pr-4 text-gray-500">
                      {(emp.company as { name: string } | undefined)?.name ?? '—'}
                    </td>
                    <td className="py-3 pr-4 text-right">{formatCurrency(emp.monthly_salary)}</td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          className="h-8 text-center w-24 mx-auto"
                          placeholder="0–100"
                          value={values[emp.id]}
                          onChange={e => setValues(prev => ({ ...prev, [emp.id]: e.target.value }))}
                        />
                        <span className="text-gray-400 text-xs">%</span>
                      </div>
                    </td>
                    {activeScenario && calc && (
                      <td className="py-3 text-right font-semibold text-blue-600">
                        {formatCurrency(calc.monthlyProvision)}
                      </td>
                    )}
                  </tr>
                )
              })}
              {employees.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-400">
                    Nenhum funcionário ativo. <a href="/funcionarios" className="text-blue-500 hover:underline">Cadastrar →</a>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  )
}
