export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import type { Employee, MonthlyPerformance, Scenario, SalaryHistory } from '@/lib/types'
import { EvaluationForm } from './evaluation-form'
import { MonthlyProvisionTable } from './monthly-provision-table'

export default async function ProvisaoPage() {
  const supabase = await createClient()
  const currentYear = new Date().getFullYear()

  const [{ data: employees }, { data: scenarios }, { data: performances }, { data: companies }, { data: salaryHistory }] =
    await Promise.all([
      supabase.from('employees').select('*, company:companies(*)').eq('active', true).order('name'),
      supabase.from('scenarios').select('*').order('company_goal_percentage'),
      supabase
        .from('monthly_performances')
        .select('*')
        .or(
          `and(year.eq.${currentYear},month.eq.7),and(year.eq.${currentYear + 1},month.eq.1)`
        ),
      supabase.from('companies').select('*').order('name'),
      supabase.from('salary_history').select('*').order('effective_date'),
    ])

  const allEmployees    = (employees     || []) as Employee[]
  const allPerformances = (performances  || []) as MonthlyPerformance[]
  const allSalaryHistory = (salaryHistory || []) as SalaryHistory[]
  const activeScenario  = ((scenarios || []) as Scenario[]).find(s => s.is_active) ?? (scenarios?.[0] as Scenario)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Avaliações & Provisão</h1>
        <p className="text-gray-500 mt-1">
          Registre as avaliações de julho e janeiro · Acompanhe a provisão mensal por funcionário
        </p>
      </div>

      <EvaluationForm
        employees={allEmployees}
        performances={allPerformances}
        year={currentYear}
        activeScenario={activeScenario}
      />

      <MonthlyProvisionTable
        employees={allEmployees}
        performances={allPerformances}
        scenarios={(scenarios || []) as Scenario[]}
        companies={companies || []}
        year={currentYear}
        salaryHistory={allSalaryHistory}
      />
    </div>
  )
}
