import type { Employee, Scenario, MonthlyPerformance, BonusCalculation } from './types'

// Tabela de tiers da 3APPS (seção 5 da política)
// Rocket usará a mesma estrutura de tiers, só muda a meta em si
export function getCompanyBonusSalaries(goalPercentage: number): number {
  if (goalPercentage < 80) return 0
  if (goalPercentage < 100) return 0.5
  if (goalPercentage < 120) return 1
  return 2
}

export function getTierLabel(goalPercentage: number): string {
  if (goalPercentage < 80) return 'Abaixo de 80% — 0 salários'
  if (goalPercentage < 100) return '80%–99,9% — 0,5 salário'
  if (goalPercentage < 120) return '100%–119,9% — 1 salário'
  return 'Acima de 120% — 2 salários'
}

// Fator proporcional para quem entrou no meio do ano (seção 8)
function getProportionalFactor(hireDate: string | null, year: number): number {
  if (!hireDate) return 1
  const hire = new Date(hireDate)
  if (hire.getFullYear() < year) return 1
  if (hire.getFullYear() > year) return 0
  const startOfYear = new Date(year, 0, 1)
  const endOfYear = new Date(year, 11, 31)
  const totalDays = (endOfYear.getTime() - startOfYear.getTime()) / 86400000 + 1
  const workedDays = (endOfYear.getTime() - hire.getTime()) / 86400000 + 1
  return Math.min(1, Math.max(0, workedDays / totalDays))
}

// Elegível para bônus geral: entrou antes de 30/setembro do ano base (seção 4)
function isGenerallyEligible(hireDate: string | null, year: number): boolean {
  if (!hireDate) return true
  const hire = new Date(hireDate)
  const sep30 = new Date(year, 8, 30) // setembro = mês 8 (0-indexed)
  return hire <= sep30
}

// Elegível para agosto: entrou antes de 31/março do ano base (seção 7.1)
function isAugustEligibleByHireDate(hireDate: string | null, year: number): boolean {
  if (!hireDate) return true
  const hire = new Date(hireDate)
  const mar31 = new Date(year, 2, 31) // março = mês 2 (0-indexed)
  return hire <= mar31
}

export function calculateBonus(
  employee: Employee,
  scenario: Scenario,
  performances: MonthlyPerformance[],
  currentMonth: number = new Date().getMonth() + 1,
  year: number = new Date().getFullYear()
): BonusCalculation {
  const empPerformances = performances.filter(p => p.employee_id === employee.id)

  const avgIndividualPerformance =
    empPerformances.length > 0
      ? empPerformances.reduce((sum, p) => sum + p.individual_performance_percentage, 0) /
        empPerformances.length
      : 0

  const eligible = isGenerallyEligible(employee.hire_date, year)
  const proportionalFactor = eligible ? getProportionalFactor(employee.hire_date, year) : 0

  // Bônus empresa: tier baseado no % de atingimento × fator proporcional
  const companyBonusSalaries = getCompanyBonusSalaries(scenario.company_goal_percentage)
  const companyBonus = companyBonusSalaries * employee.monthly_salary * proportionalFactor

  // Bônus individual: até 1 salário × performance% × fator proporcional
  // Para Rocket: individual_bonus_months = 0, então individualBonus = 0
  const individualBonus =
    employee.individual_bonus_months * (avgIndividualPerformance / 100) * employee.monthly_salary * proportionalFactor

  const totalAnnualBonus = companyBonus + individualBonus
  const monthlyProvision = totalAnnualBonus / 12

  // Agosto: 50% do bônus individual (seção 7.1)
  // Condições: elegível por data de admissão + flag manual + ter bônus individual
  const augustEligibleByDate = isAugustEligibleByHireDate(employee.hire_date, year)
  const isAugustEligible = augustEligibleByDate && employee.august_eligible && employee.individual_bonus_months > 0
  const augustPayment = isAugustEligible ? 0.5 * individualBonus : 0

  // Fevereiro: total anual − antecipação de agosto
  const februaryPayment = totalAnnualBonus - augustPayment

  const accumulatedProvision = monthlyProvision * currentMonth

  return {
    employee,
    scenario,
    avgIndividualPerformance,
    companyBonusSalaries,
    companyBonus,
    individualBonus,
    totalAnnualBonus,
    monthlyProvision,
    augustPayment,
    februaryPayment,
    accumulatedProvision,
    isAugustEligible,
    proportionalFactor,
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
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]
