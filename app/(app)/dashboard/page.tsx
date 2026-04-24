export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { calculateBonus, formatCurrency, getCompanyBonusSalaries, getTierLabel, MONTHS } from '@/lib/calculations'
import type { Employee, Scenario, MonthlyPerformance } from '@/lib/types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { TrendingUp, Users, Calendar, DollarSign, Building2, AlertCircle } from 'lucide-react'
import { ScenarioSelector } from '@/components/scenario-selector'

type SearchParams = Promise<{ scenario?: string }>

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const { scenario: scenarioId } = await searchParams
  const supabase = await createClient()
  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth() + 1

  const [
    { data: employees },
    { data: scenarios },
    { data: performances },
    { data: companies },
  ] = await Promise.all([
    supabase.from('employees').select('*, company:companies(*)').eq('active', true),
    supabase.from('scenarios').select('*').order('company_goal_percentage'),
    supabase.from('monthly_performances').select('*').eq('year', currentYear),
    supabase.from('companies').select('*'),
  ])

  if (!scenarios || scenarios.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
          <h2 className="text-lg font-semibold">Configure o banco de dados</h2>
          <p className="text-gray-500 mt-2">Execute o schema SQL no Supabase primeiro.</p>
        </div>
      </div>
    )
  }

  const activeScenario =
    scenarios.find(s => s.id === scenarioId) ||
    scenarios.find(s => s.is_active) ||
    scenarios[scenarios.length - 1]

  const allEmployees = (employees || []) as Employee[]
  const allPerformances = (performances || []) as MonthlyPerformance[]

  const calculations = allEmployees.map(emp =>
    calculateBonus(emp, activeScenario as Scenario, allPerformances, currentMonth, currentYear)
  )

  const totalMonthlyProvision  = calculations.reduce((s, c) => s + c.monthlyProvision, 0)
  const totalAccumulated       = calculations.reduce((s, c) => s + c.accumulatedProvision, 0)
  const totalAugust            = calculations.reduce((s, c) => s + c.augustPayment, 0)
  const totalFebruary          = calculations.reduce((s, c) => s + c.februaryPayment, 0)
  const totalAnnual            = calculations.reduce((s, c) => s + c.totalAnnualBonus, 0)

  // Para funcionários rateados: 50% para cada empresa independente de qual estão cadastrados
  const byCompany = (companies || []).map(company => {
    const directCalcs   = calculations.filter(c => c.employee.company_id === company.id && !c.employee.is_rateado)
    const rateadoCalcs  = calculations.filter(c => c.employee.is_rateado)

    function sum(arr: typeof calculations, factor: number, fn: (c: typeof calculations[0]) => number) {
      return arr.reduce((s, c) => s + fn(c) * factor, 0)
    }

    return {
      company,
      count: directCalcs.length,
      rateadoCount: rateadoCalcs.length,
      monthlyProvision: sum(directCalcs, 1, c => c.monthlyProvision) + sum(rateadoCalcs, 0.5, c => c.monthlyProvision),
      august:   sum(directCalcs, 1, c => c.augustPayment)   + sum(rateadoCalcs, 0.5, c => c.augustPayment),
      february: sum(directCalcs, 1, c => c.februaryPayment) + sum(rateadoCalcs, 0.5, c => c.februaryPayment),
      annual:   sum(directCalcs, 1, c => c.totalAnnualBonus) + sum(rateadoCalcs, 0.5, c => c.totalAnnualBonus),
    }
  })

  const scenarioCalcs = (scenarios as Scenario[]).map(scenario => {
    const calcs = allEmployees.map(emp =>
      calculateBonus(emp, scenario, allPerformances, currentMonth, currentYear)
    )
    return {
      scenario,
      tierSalaries: getCompanyBonusSalaries(scenario.company_goal_percentage),
      august:   calcs.reduce((s, c) => s + c.augustPayment, 0),
      february: calcs.reduce((s, c) => s + c.februaryPayment, 0),
      annual:   calcs.reduce((s, c) => s + c.totalAnnualBonus, 0),
    }
  })

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">
            Provisão de bônus {currentYear} — {MONTHS[currentMonth - 1]}
          </p>
        </div>
        <ScenarioSelector scenarios={scenarios as Scenario[]} activeScenarioId={activeScenario.id} />
      </div>

      {/* Cenário ativo */}
      <div className="flex items-center gap-3 p-4 rounded-lg border bg-white shadow-sm">
        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: activeScenario.color }} />
        <div>
          <span className="font-semibold">Cenário: {activeScenario.name}</span>
          <span className="text-gray-500 ml-2 text-sm">
            {activeScenario.company_goal_percentage}% de atingimento da meta •{' '}
            {getTierLabel(activeScenario.company_goal_percentage)}
          </span>
        </div>
        <Badge variant="outline" className="ml-auto">{allEmployees.length} funcionários</Badge>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <DollarSign className="h-4 w-4" />Provisão Mensal
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalMonthlyProvision)}</p>
            <p className="text-xs text-gray-500 mt-1">por mês (todas as empresas)</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />Acumulado {currentYear}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-600">{formatCurrency(totalAccumulated)}</p>
            <p className="text-xs text-gray-500 mt-1">{currentMonth} meses provisionados</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-amber-500" />Pagamento Agosto
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-amber-600">{formatCurrency(totalAugust)}</p>
            <p className="text-xs text-gray-500 mt-1">50% do bônus individual (antecipação)</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-green-500" />Pagamento Fevereiro/{currentYear + 1}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{formatCurrency(totalFebruary)}</p>
            <p className="text-xs text-gray-500 mt-1">empresa + saldo individual</p>
          </CardContent>
        </Card>
      </div>

      {/* Por empresa */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {byCompany.map(({ company, count, rateadoCount, monthlyProvision, august, february, annual }) => (
          <Card key={company.id} className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="h-5 w-5 text-slate-600" />
                {company.name}
                <Badge variant="secondary" className="ml-auto">{count} diretos{rateadoCount > 0 ? ` + ${rateadoCount} rateados` : ''}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Provisão mensal</span>
                <span className="font-semibold">{formatCurrency(monthlyProvision)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Pagamento agosto</span>
                <span className="font-semibold text-amber-600">{formatCurrency(august)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Pagamento fevereiro/{currentYear + 1}</span>
                <span className="font-semibold text-green-600">{formatCurrency(february)}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-sm font-bold">
                <span>Total bônus anual</span>
                <span>{formatCurrency(annual)}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Comparação por cenário */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" />Comparação por Cenário</CardTitle>
          <CardDescription>Impacto financeiro em cada tier de atingimento de meta</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">Cenário</th>
                  <th className="text-center py-3 pr-4 font-medium text-gray-500">Sal. Empresa</th>
                  <th className="text-right py-3 pr-4 font-medium text-gray-500">Agosto</th>
                  <th className="text-right py-3 pr-4 font-medium text-gray-500">Fevereiro/{currentYear + 1}</th>
                  <th className="text-right py-3 font-medium text-gray-500">Total Anual</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {scenarioCalcs.map(({ scenario, tierSalaries, august, february, annual }) => (
                  <tr key={scenario.id} className={scenario.id === activeScenario.id ? 'bg-slate-50' : ''}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: scenario.color }} />
                        <span className="font-medium">{scenario.name}</span>
                        {scenario.id === activeScenario.id && (
                          <Badge variant="outline" className="text-xs py-0">ativo</Badge>
                        )}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-center font-medium">{tierSalaries} sal.</td>
                    <td className="py-3 pr-4 text-right text-amber-600 font-medium">{formatCurrency(august)}</td>
                    <td className="py-3 pr-4 text-right text-green-600 font-medium">{formatCurrency(february)}</td>
                    <td className="py-3 text-right font-bold">{formatCurrency(annual)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Detalhamento por funcionário */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle>Detalhamento por Funcionário</CardTitle>
          <CardDescription>
            Cenário: {activeScenario.name} — {getTierLabel(activeScenario.company_goal_percentage)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 pr-3 font-medium text-gray-500">Funcionário</th>
                  <th className="text-left py-3 pr-3 font-medium text-gray-500">Empresa</th>
                  <th className="text-right py-3 pr-3 font-medium text-gray-500">Salário</th>
                  <th className="text-right py-3 pr-3 font-medium text-gray-500">Perf. Ind.</th>
                  <th className="text-right py-3 pr-3 font-medium text-gray-500">Bônus Empresa</th>
                  <th className="text-right py-3 pr-3 font-medium text-gray-500">Bônus Ind.</th>
                  <th className="text-right py-3 pr-3 font-medium text-gray-500">Agosto</th>
                  <th className="text-right py-3 font-medium text-gray-500">Fev/{currentYear + 1}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {calculations.map(calc => (
                  <tr key={calc.employee.id} className="hover:bg-gray-50">
                    <td className="py-3 pr-3">
                      <p className="font-medium">{calc.employee.name}</p>
                      {calc.employee.role && <p className="text-xs text-gray-400">{calc.employee.role}</p>}
                      {calc.proportionalFactor < 1 && (
                        <p className="text-xs text-amber-500">{(calc.proportionalFactor * 100).toFixed(0)}% do ano</p>
                      )}
                      {calc.employee.is_rateado && (
                        <p className="text-xs text-purple-600">rateado 50/50</p>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-gray-600">
                      {(calc.employee.company as { name: string } | undefined)?.name ?? '—'}
                    </td>
                    <td className="py-3 pr-3 text-right">{formatCurrency(calc.employee.monthly_salary)}</td>
                    <td className="py-3 pr-3 text-right">
                      {calc.employee.individual_bonus_months > 0 ? `${calc.avgIndividualPerformance.toFixed(0)}%` : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="py-3 pr-3 text-right">{formatCurrency(calc.companyBonus)}</td>
                    <td className="py-3 pr-3 text-right">{formatCurrency(calc.individualBonus)}</td>
                    <td className="py-3 pr-3 text-right text-amber-600">
                      {calc.isAugustEligible ? formatCurrency(calc.augustPayment) : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="py-3 text-right text-green-600">{formatCurrency(calc.februaryPayment)}</td>
                  </tr>
                ))}
                {calculations.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-gray-400">
                      Nenhum funcionário ativo.{' '}
                      <a href="/funcionarios" className="text-blue-500 hover:underline">Cadastrar →</a>
                    </td>
                  </tr>
                )}
              </tbody>
              {calculations.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 font-bold bg-gray-50">
                    <td colSpan={4} className="py-3 pr-3">Total</td>
                    <td className="py-3 pr-3 text-right">{formatCurrency(calculations.reduce((s,c) => s + c.companyBonus, 0))}</td>
                    <td className="py-3 pr-3 text-right">{formatCurrency(calculations.reduce((s,c) => s + c.individualBonus, 0))}</td>
                    <td className="py-3 pr-3 text-right text-amber-600">{formatCurrency(totalAugust)}</td>
                    <td className="py-3 text-right text-green-600">{formatCurrency(totalFebruary)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
