'use client'

import { useState } from 'react'
import type { Employee, MonthlyPerformance, Scenario, SalaryHistory } from '@/lib/types'
import type { Company } from '@/lib/types'
import { calculateMonthlyProvisions, formatCurrency, MONTHS } from '@/lib/calculations'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BarChart3 } from 'lucide-react'

type Props = {
  employees: Employee[]
  performances: MonthlyPerformance[]
  scenarios: Scenario[]
  companies: Company[]
  year: number
  salaryHistory: SalaryHistory[]
}

export function MonthlyProvisionTable({ employees, performances, scenarios, companies, year, salaryHistory }: Props) {
  const currentMonth = new Date().getMonth() + 1
  const activeScenario = scenarios.find(s => s.is_active) ?? scenarios[0]
  const [selectedScenarioId, setSelectedScenarioId] = useState(activeScenario?.id ?? '')
  const [companyFilter, setCompanyFilter] = useState<string>('all')

  const scenario = scenarios.find(s => s.id === selectedScenarioId) ?? activeScenario
  if (!scenario) return null

  const filteredEmployees = employees.filter(emp => {
    if (companyFilter === 'all') return true
    return emp.company_id === companyFilter
  })

  // Para rateados: se filtro for empresa específica, inclui mas mostra 50%
  const rows = filteredEmployees.map(emp => {
    const rateioFactor = emp.is_rateado && companyFilter !== 'all' ? 0.5 : 1
    const monthlyValues = calculateMonthlyProvisions(emp, scenario, performances, year, salaryHistory)
      .map(v => v * rateioFactor)
    const totalAnual = monthlyValues.reduce((s, v) => s + v, 0)
    const totalAcumulado = monthlyValues.slice(0, currentMonth).reduce((s, v) => s + v, 0)
    return { emp, monthlyValues, totalAnual, totalAcumulado, rateioFactor }
  })

  // Totals per month
  const monthTotals = MONTHS.map((_, i) =>
    rows.reduce((sum, r) => sum + r.monthlyValues[i], 0)
  )
  const totalAnual = rows.reduce((sum, r) => sum + r.totalAnual, 0)
  const totalAcumulado = rows.reduce((sum, r) => sum + r.totalAcumulado, 0)

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Provisão Mensal por Funcionário — {year}
            </CardTitle>
            <CardDescription>
              Valor provisionado por mês · Cenário: {scenario?.name}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Filtro empresa */}
            <div className="flex rounded-lg border overflow-hidden text-xs">
              <button
                onClick={() => setCompanyFilter('all')}
                className={`px-3 py-1.5 transition-colors ${companyFilter === 'all' ? 'bg-slate-900 text-white' : 'hover:bg-gray-50'}`}
              >
                Todas
              </button>
              {companies.map(c => (
                <button
                  key={c.id}
                  onClick={() => setCompanyFilter(c.id)}
                  className={`px-3 py-1.5 border-l transition-colors ${companyFilter === c.id ? 'bg-slate-900 text-white' : 'hover:bg-gray-50'}`}
                >
                  {c.name}
                </button>
              ))}
            </div>
            {/* Filtro cenário */}
            <div className="flex rounded-lg border overflow-hidden text-xs">
              {scenarios.map(s => (
                <button
                  key={s.id}
                  onClick={() => setSelectedScenarioId(s.id)}
                  className={`px-3 py-1.5 border-l first:border-l-0 transition-colors ${selectedScenarioId === s.id ? 'text-white' : 'hover:bg-gray-50'}`}
                  style={selectedScenarioId === s.id ? { backgroundColor: s.color } : {}}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2.5 pr-3 font-medium text-gray-500 sticky left-0 bg-white min-w-36">
                  Funcionário
                </th>
                {MONTHS.map((m, i) => (
                  <th
                    key={i}
                    className={`text-right py-2.5 px-2 font-medium min-w-20 ${
                      i + 1 === currentMonth
                        ? 'text-blue-600 bg-blue-50'
                        : i + 1 < currentMonth
                        ? 'text-gray-500'
                        : 'text-gray-300'
                    }`}
                  >
                    {m.slice(0, 3)}
                    {i + 1 === currentMonth && (
                      <span className="block text-[10px] font-normal">atual</span>
                    )}
                  </th>
                ))}
                <th className="text-right py-2.5 px-2 font-semibold text-gray-700 min-w-24 border-l">Total ano</th>
                <th className="text-right py-2.5 pl-2 font-semibold text-blue-600 min-w-24">Acumulado</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map(({ emp, monthlyValues, totalAnual: rowTotal, totalAcumulado: rowAcumulado, rateioFactor }) => {
                const company = (emp.company as { name: string } | undefined)?.name
                return (
                  <tr key={emp.id} className="hover:bg-gray-50">
                    <td className="py-2.5 pr-3 sticky left-0 bg-white">
                      <p className="font-medium">{emp.name}</p>
                      {emp.is_rateado
                        ? <p className="text-purple-600 text-xs">Group{companyFilter !== 'all' ? ' (50%)' : ''}</p>
                        : <p className="text-gray-400">{company}</p>}
                    </td>
                    {monthlyValues.map((val, i) => (
                      <td
                        key={i}
                        className={`text-right py-2.5 px-2 ${
                          i + 1 === currentMonth
                            ? 'bg-blue-50 font-semibold text-blue-700'
                            : i + 1 < currentMonth
                            ? 'text-gray-700'
                            : 'text-gray-300'
                        }`}
                      >
                        {val === 0 ? <span className="text-gray-200">—</span> : formatCurrency(val).replace('R$\u00a0', 'R$ ')}
                      </td>
                    ))}
                    <td className="text-right py-2.5 px-2 font-semibold border-l">
                      {formatCurrency(rowTotal)}
                    </td>
                    <td className="text-right py-2.5 pl-2 font-semibold text-blue-600">
                      {formatCurrency(rowAcumulado)}
                    </td>
                  </tr>
                )
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={15} className="py-8 text-center text-gray-400">
                    Nenhum funcionário encontrado para o filtro selecionado.
                  </td>
                </tr>
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr className="border-t-2 bg-gray-50 font-bold">
                  <td className="py-2.5 pr-3 sticky left-0 bg-gray-50 text-gray-700">Total</td>
                  {monthTotals.map((total, i) => (
                    <td
                      key={i}
                      className={`text-right py-2.5 px-2 ${
                        i + 1 === currentMonth ? 'bg-blue-100 text-blue-700' : ''
                      }`}
                    >
                      {formatCurrency(total)}
                    </td>
                  ))}
                  <td className="text-right py-2.5 px-2 border-l">{formatCurrency(totalAnual)}</td>
                  <td className="text-right py-2.5 pl-2 text-blue-600">{formatCurrency(totalAcumulado)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        <div className="mt-4 flex flex-wrap gap-4 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm bg-blue-100 border border-blue-300" />
            Mês atual
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm bg-gray-100 border" />
            Meses passados
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm bg-white border border-gray-200" />
            Meses futuros (projeção)
          </span>
          <span className="ml-auto text-gray-400">
            * Valores assumem máximo potencial para avaliações ainda não registradas
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
