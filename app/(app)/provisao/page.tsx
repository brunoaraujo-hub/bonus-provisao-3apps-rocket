export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import type { Employee, MonthlyPerformance } from '@/lib/types'
import { formatCurrency, MONTHS } from '@/lib/calculations'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PerformanceTable } from './performance-table'

type SearchParams = Promise<{ year?: string; month?: string }>

export default async function ProvisaoPage({ searchParams }: { searchParams: SearchParams }) {
  const { year: yearStr, month: monthStr } = await searchParams
  const supabase = await createClient()
  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth() + 1

  const year = parseInt(yearStr || String(currentYear))
  const month = parseInt(monthStr || String(currentMonth))

  const [{ data: employees }, { data: performances }, { data: scenarios }] = await Promise.all([
    supabase
      .from('employees')
      .select('*, company:companies(*)')
      .eq('active', true)
      .order('name'),
    supabase
      .from('monthly_performances')
      .select('*')
      .eq('year', year),
    supabase.from('scenarios').select('*').eq('is_active', true).single(),
  ])

  const allEmployees = (employees || []) as Employee[]
  const allPerformances = (performances || []) as MonthlyPerformance[]
  const activeScenario = scenarios

  const monthPerfs = allPerformances.filter(p => p.month === month)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Provisão Mensal</h1>
          <p className="text-gray-500 mt-1">
            Registre o desempenho individual mensal de cada funcionário
          </p>
        </div>
      </div>

      <Card className="border-0 shadow-sm bg-blue-50">
        <CardContent className="pt-4">
          <p className="text-sm text-blue-800">
            <strong>Como usar:</strong> Para cada mês, insira o percentual de desempenho individual (0–100%) de cada
            funcionário. Este valor é usado para calcular a parcela individual do bônus. A meta da empresa é
            configurada nos Cenários e se aplica a todos.
          </p>
        </CardContent>
      </Card>

      <PerformanceTable
        employees={allEmployees}
        performances={allPerformances}
        monthPerformances={monthPerfs}
        year={year}
        month={month}
        currentYear={currentYear}
        currentMonth={currentMonth}
        activeScenario={activeScenario}
      />

      {/* Year summary */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Resumo de Desempenho {year}</CardTitle>
          <CardDescription>Média acumulada por funcionário</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-3 font-medium text-gray-500 w-36">Funcionário</th>
                  {MONTHS.map((m, i) => (
                    <th key={i} className={`text-center py-2 px-1 font-medium text-gray-500 ${i + 1 === month ? 'bg-blue-50' : ''}`}>
                      {m.slice(0, 3)}
                    </th>
                  ))}
                  <th className="text-right py-2 pl-3 font-medium text-gray-500">Média</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {allEmployees.map(emp => {
                  const empPerfs = allPerformances.filter(p => p.employee_id === emp.id)
                  const avg = empPerfs.length > 0
                    ? empPerfs.reduce((s, p) => s + p.individual_performance_percentage, 0) / empPerfs.length
                    : 0

                  return (
                    <tr key={emp.id} className="hover:bg-gray-50">
                      <td className="py-2 pr-3 font-medium">{emp.name}</td>
                      {MONTHS.map((_, i) => {
                        const perf = empPerfs.find(p => p.month === i + 1)
                        return (
                          <td
                            key={i}
                            className={`text-center py-2 px-1 ${i + 1 === month ? 'bg-blue-50' : ''}`}
                          >
                            {perf ? (
                              <span className={`font-medium ${perf.individual_performance_percentage >= 80 ? 'text-green-600' : perf.individual_performance_percentage >= 50 ? 'text-amber-600' : 'text-red-500'}`}>
                                {perf.individual_performance_percentage.toFixed(0)}%
                              </span>
                            ) : (
                              <span className="text-gray-300">—</span>
                            )}
                          </td>
                        )
                      })}
                      <td className="text-right py-2 pl-3 font-bold">
                        {avg > 0 ? `${avg.toFixed(0)}%` : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
