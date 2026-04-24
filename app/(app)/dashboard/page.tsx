export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { calculateBonus, formatCurrency, getCompanyBonusSalaries, getTierLabel, MONTHS } from '@/lib/calculations'
import type { Employee, Scenario, MonthlyPerformance, SalaryHistory } from '@/lib/types'
import type { Company } from '@/lib/types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { TrendingUp, Calendar, DollarSign, Building2, AlertCircle } from 'lucide-react'
import { CompanyFilter, ScenarioSelectors } from '@/components/dashboard-filters'

type SearchParams = Promise<{ company?: string; sc_0?: string; sc_1?: string }>

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const { company: companyParam, sc_0, sc_1 } = await searchParams
  const supabase = await createClient()
  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth() + 1

  const [
    { data: employees },
    { data: scenarios },
    { data: performances },
    { data: companies },
    { data: salaryHistory },
  ] = await Promise.all([
    supabase.from('employees').select('*, company:companies(*)').eq('active', true),
    supabase.from('scenarios').select('*').order('company_goal_percentage'),
    supabase.from('monthly_performances').select('*').eq('year', currentYear),
    supabase.from('companies').select('*').order('name'),
    supabase.from('salary_history').select('*').order('effective_date'),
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

  const allEmployees     = (employees     || []) as Employee[]
  const allPerformances  = (performances  || []) as MonthlyPerformance[]
  const allSalaryHistory = (salaryHistory || []) as SalaryHistory[]
  const sortedCompanies = (companies || []) as Company[]
  const allScenarios = scenarios as Scenario[]

  const defaultScenario = allScenarios.find(s => s.is_active) ?? allScenarios[allScenarios.length - 1]

  // Map each company (sorted by name) to its selected scenario via sc_0, sc_1
  const companyScenarioIds: Record<string, string> = {}
  const companyScenarioMap: Record<string, Scenario> = {}
  sortedCompanies.forEach((company, i) => {
    const paramId = i === 0 ? sc_0 : sc_1
    const scenario = allScenarios.find(s => s.id === paramId) ?? defaultScenario
    companyScenarioIds[company.id] = scenario.id
    companyScenarioMap[company.id] = scenario
  })

  function getEmployeeScenario(emp: Employee): Scenario {
    return companyScenarioMap[emp.company_id] ?? defaultScenario
  }

  const companyFilter = companyParam ?? 'all'

  // Filtered employees for detail table (rateados always included when filtering)
  const filteredEmployees = companyFilter === 'all'
    ? allEmployees
    : allEmployees.filter(e => e.company_id === companyFilter || e.is_rateado)

  const calculations = filteredEmployees.map(emp =>
    calculateBonus(emp, getEmployeeScenario(emp), allPerformances, currentMonth, currentYear, allSalaryHistory)
  )

  // Rateados count at 50% when filtered by company
  const rf = (emp: Employee) => emp.is_rateado && companyFilter !== 'all' ? 0.5 : 1

  const totalMonthlyProvision = calculations.reduce((s, c) => s + c.monthlyProvision * rf(c.employee), 0)
  const totalAccumulated      = calculations.reduce((s, c) => s + c.accumulatedProvision * rf(c.employee), 0)
  const totalAugust           = calculations.reduce((s, c) => s + c.augustPayment * rf(c.employee), 0)
  const totalFebruary         = calculations.reduce((s, c) => s + c.februaryPayment * rf(c.employee), 0)

  // Per-company summary cards
  const rateadoEmps = allEmployees.filter(e => e.is_rateado)
  const byCompany = sortedCompanies.map(company => {
    const scenario = companyScenarioMap[company.id] ?? defaultScenario
    const directEmps = allEmployees.filter(e => e.company_id === company.id && !e.is_rateado)
    const directCalcs = directEmps.map(e => calculateBonus(e, scenario, allPerformances, currentMonth, currentYear, allSalaryHistory))
    const rateadoCalcs = rateadoEmps.map(e => calculateBonus(e, scenario, allPerformances, currentMonth, currentYear, allSalaryHistory))
    const sum = (arr: typeof directCalcs, factor: number, fn: (c: typeof directCalcs[0]) => number) =>
      arr.reduce((s, c) => s + fn(c) * factor, 0)
    return {
      company,
      scenario,
      count: directEmps.length,
      rateadoCount: rateadoEmps.length,
      monthlyProvision: sum(directCalcs, 1, c => c.monthlyProvision) + sum(rateadoCalcs, 0.5, c => c.monthlyProvision),
      august:   sum(directCalcs, 1, c => c.augustPayment)    + sum(rateadoCalcs, 0.5, c => c.augustPayment),
      february: sum(directCalcs, 1, c => c.februaryPayment)  + sum(rateadoCalcs, 0.5, c => c.februaryPayment),
      annual:   sum(directCalcs, 1, c => c.totalAnnualBonus) + sum(rateadoCalcs, 0.5, c => c.totalAnnualBonus),
    }
  })

  // Tier simulation table: each row = tier, each column = company
  const tierTable = allScenarios.map(tierScenario => {
    const companyTotals = sortedCompanies.map(company => {
      const directs  = allEmployees.filter(e => e.company_id === company.id && !e.is_rateado)
        .map(e => calculateBonus(e, tierScenario, allPerformances, currentMonth, currentYear, allSalaryHistory))
      const rateados = rateadoEmps
        .map(e => calculateBonus(e, tierScenario, allPerformances, currentMonth, currentYear, allSalaryHistory))
      const annual   = directs.reduce((s,c) => s + c.totalAnnualBonus, 0) + rateados.reduce((s,c) => s + c.totalAnnualBonus * 0.5, 0)
      const monthly  = directs.reduce((s,c) => s + c.monthlyProvision, 0) + rateados.reduce((s,c) => s + c.monthlyProvision * 0.5, 0)
      return { company, annual, monthly, isSelected: companyScenarioIds[company.id] === tierScenario.id }
    })
    return {
      tierScenario,
      companyTotals,
      totalAnnual:  companyTotals.reduce((s, c) => s + c.annual, 0),
      totalMonthly: companyTotals.reduce((s, c) => s + c.monthly, 0),
    }
  })

  const selectedCompanyName = sortedCompanies.find(c => c.id === companyFilter)?.name

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-6 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">
            Provisão de bônus {currentYear} — {MONTHS[currentMonth - 1]}
          </p>
        </div>
        <CompanyFilter companies={sortedCompanies} companyFilter={companyFilter} />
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
            <p className="text-xs text-gray-500 mt-1">{selectedCompanyName ?? 'todas as empresas'}</p>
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

      {/* Scenario selectors */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
            Cenários de Meta
          </CardTitle>
          <CardDescription>Selecione o tier de atingimento de meta para cada empresa</CardDescription>
        </CardHeader>
        <CardContent>
          <ScenarioSelectors
            companies={sortedCompanies}
            scenarios={allScenarios}
            companyScenarioIds={companyScenarioIds}
          />
        </CardContent>
      </Card>

      {/* Per-company cards (only when showing all) */}
      {companyFilter === 'all' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {byCompany.map(({ company, scenario, count, rateadoCount, monthlyProvision, august, february, annual }) => (
            <Card key={company.id} className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Building2 className="h-5 w-5 text-slate-600" />
                  {company.name}
                  <div className="ml-auto flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: scenario.color }} />
                    <span className="text-xs font-normal text-gray-500">{scenario.name}</span>
                    <Badge variant="secondary">
                      {count} dir.{rateadoCount > 0 ? ` + ${rateadoCount} rat.` : ''}
                    </Badge>
                  </div>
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
      )}

      {/* Tier simulation table */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Simulação por Cenário</CardTitle>
          <CardDescription>
            Custo anual de bônus por empresa em cada tier · ponto = cenário selecionado
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">Cenário</th>
                  <th className="text-center py-3 pr-4 font-medium text-gray-500">Sal. Emp.</th>
                  {sortedCompanies.map(c => (
                    <th key={c.id} className="text-right py-3 pr-4 font-medium text-gray-500">{c.name}</th>
                  ))}
                  <th className="text-right py-3 font-medium text-gray-500">Total Anual</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {tierTable.map(({ tierScenario, companyTotals, totalAnnual }) => {
                  const currentSelectedTotal = companyTotals
                    .filter(ct => ct.isSelected)
                    .reduce((s, ct) => s + ct.annual, 0)
                  const isCombinedSelected = companyTotals.every(ct => ct.isSelected)
                  return (
                    <tr key={tierScenario.id} className={isCombinedSelected ? 'bg-slate-50' : ''}>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tierScenario.color }} />
                          <span className="font-medium">{tierScenario.name}</span>
                        </div>
                        <p className="text-xs text-gray-400 ml-4">{getTierLabel(tierScenario.company_goal_percentage)}</p>
                      </td>
                      <td className="py-3 pr-4 text-center text-gray-500 text-xs">
                        {getCompanyBonusSalaries(tierScenario.company_goal_percentage)} sal.
                      </td>
                      {companyTotals.map(ct => (
                        <td
                          key={ct.company.id}
                          className={`py-3 pr-4 text-right font-medium ${ct.isSelected ? 'text-gray-900' : 'text-gray-400'}`}
                        >
                          <span className="inline-flex items-center gap-1 justify-end">
                            {ct.isSelected && (
                              <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: tierScenario.color }} />
                            )}
                            {formatCurrency(ct.annual)}
                          </span>
                        </td>
                      ))}
                      <td className={`py-3 text-right font-bold ${isCombinedSelected ? '' : 'text-gray-400'}`}>
                        {formatCurrency(totalAnnual)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Employee detail table */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle>Detalhamento por Funcionário</CardTitle>
          <CardDescription>
            {selectedCompanyName
              ? `${selectedCompanyName} — cenário: ${companyScenarioMap[companyFilter]?.name ?? ''}`
              : `Todos · cenários: ${sortedCompanies.map(c => `${c.name} ${companyScenarioMap[c.id]?.name}`).join(', ')}`}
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
                {calculations.map(calc => {
                  const factor = rf(calc.employee)
                  const companyName = (calc.employee.company as { name: string } | undefined)?.name
                  return (
                    <tr key={calc.employee.id} className="hover:bg-gray-50">
                      <td className="py-3 pr-3">
                        <p className="font-medium">{calc.employee.name}</p>
                        {calc.employee.role && <p className="text-xs text-gray-400">{calc.employee.role}</p>}
                        {calc.proportionalFactor < 1 && (
                          <p className="text-xs text-amber-500">{(calc.proportionalFactor * 100).toFixed(0)}% do ano</p>
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        {calc.employee.is_rateado
                          ? <span className="text-purple-700 font-medium">Group{companyFilter !== 'all' && <span className="text-xs font-normal text-purple-500 ml-1">(50%)</span>}</span>
                          : <span className="text-gray-600">{companyName ?? '—'}</span>}
                      </td>
                      <td className="py-3 pr-3 text-right">{formatCurrency(calc.employee.monthly_salary)}</td>
                      <td className="py-3 pr-3 text-right">
                        {calc.employee.individual_bonus_months > 0
                          ? `${calc.avgIndividualPerformance.toFixed(0)}%`
                          : <span className="text-gray-300">—</span>}
                      </td>
                      <td className="py-3 pr-3 text-right">{formatCurrency(calc.companyBonus * factor)}</td>
                      <td className="py-3 pr-3 text-right">{formatCurrency(calc.individualBonus * factor)}</td>
                      <td className="py-3 pr-3 text-right text-amber-600">
                        {calc.isAugustEligible
                          ? formatCurrency(calc.augustPayment * factor)
                          : <span className="text-gray-300">—</span>}
                      </td>
                      <td className="py-3 text-right text-green-600">{formatCurrency(calc.februaryPayment * factor)}</td>
                    </tr>
                  )
                })}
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
                    <td className="py-3 pr-3 text-right">{formatCurrency(calculations.reduce((s,c) => s + c.companyBonus * rf(c.employee), 0))}</td>
                    <td className="py-3 pr-3 text-right">{formatCurrency(calculations.reduce((s,c) => s + c.individualBonus * rf(c.employee), 0))}</td>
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
