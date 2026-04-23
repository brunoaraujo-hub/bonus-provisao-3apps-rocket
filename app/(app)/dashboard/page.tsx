export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { calculateBonus, formatCurrency, MONTHS } from '@/lib/calculations'
import type { Employee, Scenario, MonthlyPerformance } from '@/lib/types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  TrendingUp,
  Users,
  Calendar,
  DollarSign,
  Building2,
  AlertCircle,
} from 'lucide-react'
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
    calculateBonus(emp, activeScenario as Scenario, allPerformances, currentMonth)
  )

  const totalMonthlyProvision = calculations.reduce((s, c) => s + c.monthlyProvision, 0)
  const totalAccumulated = calculations.reduce((s, c) => s + c.accumulatedProvision, 0)
  const totalAugust = calculations.reduce((s, c) => s + c.augustPayment, 0)
  const totalDecember = calculations.reduce((s, c) => s + c.decemberPayment, 0)
  const totalAnnual = calculations.reduce((s, c) => s + c.totalAnnualBonus, 0)

  const byCompany = (companies || []).map(company => {
    const empCalcs = calculations.filter(c => c.employee.company_id === company.id)
    return {
      company,
      count: empCalcs.length,
      monthlyProvision: empCalcs.reduce((s, c) => s + c.monthlyProvision, 0),
      august: empCalcs.reduce((s, c) => s + c.augustPayment, 0),
      december: empCalcs.reduce((s, c) => s + c.decemberPayment, 0),
      annual: empCalcs.reduce((s, c) => s + c.totalAnnualBonus, 0),
    }
  })

  const scenarioCalcs = scenarios.map(scenario => {
    const calcs = allEmployees.map(emp =>
      calculateBonus(emp, scenario as Scenario, allPerformances, currentMonth)
    )
    return {
      scenario,
      august: calcs.reduce((s, c) => s + c.augustPayment, 0),
      december: calcs.reduce((s, c) => s + c.decemberPayment, 0),
      annual: calcs.reduce((s, c) => s + c.totalAnnualBonus, 0),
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

      {/* Active scenario badge */}
      <div className="flex items-center gap-3 p-4 rounded-lg border bg-white shadow-sm">
        <div
          className="w-3 h-3 rounded-full flex-shrink-0"
          style={{ backgroundColor: activeScenario.color }}
        />
        <div>
          <span className="font-semibold">Cenário ativo: {activeScenario.name}</span>
          <span className="text-gray-500 ml-2 text-sm">
            Meta da empresa: {activeScenario.company_goal_percentage}% •{' '}
            {activeScenario.description}
          </span>
        </div>
        <Badge variant="outline" className="ml-auto">
          {allEmployees.length} funcionários
        </Badge>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Provisão Mensal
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
              <TrendingUp className="h-4 w-4" />
              Acumulado {currentYear}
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
              <Calendar className="h-4 w-4 text-amber-500" />
              Pagamento Agosto
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-amber-600">{formatCurrency(totalAugust)}</p>
            <p className="text-xs text-gray-500 mt-1">antecipação (50% de 1 salário)</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-green-500" />
              Pagamento Dezembro
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{formatCurrency(totalDecember)}</p>
            <p className="text-xs text-gray-500 mt-1">bônus total − antecipação</p>
          </CardContent>
        </Card>
      </div>

      {/* By Company */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {byCompany.map(({ company, count, monthlyProvision, august, december, annual }) => (
          <Card key={company.id} className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="h-5 w-5 text-slate-600" />
                {company.name}
                <Badge variant="secondary" className="ml-auto">
                  {count} funcionários
                </Badge>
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
                <span className="text-gray-500">Pagamento dezembro</span>
                <span className="font-semibold text-green-600">{formatCurrency(december)}</span>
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

      {/* Scenario comparison */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Comparação por Cenário
          </CardTitle>
          <CardDescription>
            Visão geral dos pagamentos em cada cenário (todas as empresas)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">Cenário</th>
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">Meta Empresa</th>
                  <th className="text-right py-3 pr-4 font-medium text-gray-500">Agosto</th>
                  <th className="text-right py-3 pr-4 font-medium text-gray-500">Dezembro</th>
                  <th className="text-right py-3 font-medium text-gray-500">Total Anual</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {scenarioCalcs.map(({ scenario, august, december, annual }) => (
                  <tr
                    key={scenario.id}
                    className={scenario.id === activeScenario.id ? 'bg-slate-50' : ''}
                  >
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: scenario.color }}
                        />
                        <span className="font-medium">{scenario.name}</span>
                        {scenario.id === activeScenario.id && (
                          <Badge variant="outline" className="text-xs py-0">ativo</Badge>
                        )}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-gray-600">{scenario.company_goal_percentage}%</td>
                    <td className="py-3 pr-4 text-right text-amber-600 font-medium">
                      {formatCurrency(august)}
                    </td>
                    <td className="py-3 pr-4 text-right text-green-600 font-medium">
                      {formatCurrency(december)}
                    </td>
                    <td className="py-3 text-right font-bold">{formatCurrency(annual)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Employee detail table */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle>Detalhamento por Funcionário</CardTitle>
          <CardDescription>Cenário: {activeScenario.name} ({activeScenario.company_goal_percentage}% meta)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">Funcionário</th>
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">Empresa</th>
                  <th className="text-right py-3 pr-4 font-medium text-gray-500">Salário</th>
                  <th className="text-right py-3 pr-4 font-medium text-gray-500">Perf. Ind.</th>
                  <th className="text-right py-3 pr-4 font-medium text-gray-500">Bônus Anual</th>
                  <th className="text-right py-3 pr-4 font-medium text-gray-500">Agosto</th>
                  <th className="text-right py-3 font-medium text-gray-500">Dezembro</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {calculations.map(calc => (
                  <tr key={calc.employee.id} className="hover:bg-gray-50">
                    <td className="py-3 pr-4">
                      <p className="font-medium">{calc.employee.name}</p>
                      {calc.employee.role && (
                        <p className="text-xs text-gray-400">{calc.employee.role}</p>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-gray-600">
                      {(calc.employee.company as { name: string } | undefined)?.name ?? '—'}
                    </td>
                    <td className="py-3 pr-4 text-right">
                      {formatCurrency(calc.employee.monthly_salary)}
                    </td>
                    <td className="py-3 pr-4 text-right">
                      {calc.avgIndividualPerformance.toFixed(0)}%
                    </td>
                    <td className="py-3 pr-4 text-right font-semibold">
                      {formatCurrency(calc.totalAnnualBonus)}
                    </td>
                    <td className="py-3 pr-4 text-right text-amber-600">
                      {formatCurrency(calc.augustPayment)}
                    </td>
                    <td className="py-3 text-right text-green-600">
                      {formatCurrency(calc.decemberPayment)}
                    </td>
                  </tr>
                ))}
                {calculations.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-gray-400">
                      Nenhum funcionário cadastrado ainda.{' '}
                      <a href="/funcionarios" className="text-blue-500 hover:underline">
                        Cadastrar funcionários →
                      </a>
                    </td>
                  </tr>
                )}
              </tbody>
              {calculations.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 font-bold bg-gray-50">
                    <td colSpan={4} className="py-3 pr-4">Total</td>
                    <td className="py-3 pr-4 text-right">{formatCurrency(totalAnnual)}</td>
                    <td className="py-3 pr-4 text-right text-amber-600">{formatCurrency(totalAugust)}</td>
                    <td className="py-3 text-right text-green-600">{formatCurrency(totalDecember)}</td>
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
