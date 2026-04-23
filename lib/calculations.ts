import type { Employee, Scenario, MonthlyPerformance, BonusCalculation } from './types'

export function calculateBonus(
  employee: Employee,
  scenario: Scenario,
  performances: MonthlyPerformance[],
  currentMonth: number = new Date().getMonth() + 1
): BonusCalculation {
  const empPerformances = performances.filter(p => p.employee_id === employee.id)

  const avgIndividualPerformance =
    empPerformances.length > 0
      ? empPerformances.reduce((sum, p) => sum + p.individual_performance_percentage, 0) /
        empPerformances.length
      : 0

  const companyBonus =
    employee.company_bonus_months * (scenario.company_goal_percentage / 100) * employee.monthly_salary

  const individualBonus =
    employee.individual_bonus_months * (avgIndividualPerformance / 100) * employee.monthly_salary

  const totalAnnualBonus = companyBonus + individualBonus
  const monthlyProvision = totalAnnualBonus / 12

  const augustEligible = employee.august_eligible && avgIndividualPerformance > 0
  const augustPayment = augustEligible ? 0.5 * employee.monthly_salary : 0
  const decemberPayment = totalAnnualBonus - augustPayment

  const accumulatedProvision = monthlyProvision * currentMonth

  return {
    employee,
    scenario,
    avgIndividualPerformance,
    companyBonus,
    individualBonus,
    totalAnnualBonus,
    monthlyProvision,
    augustPayment,
    decemberPayment,
    accumulatedProvision,
  }
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`
}

export const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
]
