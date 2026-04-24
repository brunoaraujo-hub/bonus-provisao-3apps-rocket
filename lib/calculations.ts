import type { Employee, Scenario, MonthlyPerformance, BonusCalculation } from './types'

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

function getProportionalFactor(hireDate: string | null, year: number): number {
  if (!hireDate) return 1
  const hire = new Date(hireDate)
  if (hire.getFullYear() < year) return 1
  if (hire.getFullYear() > year) return 0
  const endOfYear = new Date(year, 11, 31)
  const totalDays = 365
  const workedDays = Math.round((endOfYear.getTime() - hire.getTime()) / 86400000) + 1
  return Math.min(1, Math.max(0, workedDays / totalDays))
}

function isGenerallyEligible(hireDate: string | null, year: number): boolean {
  if (!hireDate) return true
  const hire = new Date(hireDate)
  return hire <= new Date(year, 8, 30) // antes de 30/setembro
}

function isAugustEligibleByHireDate(hireDate: string | null, year: number): boolean {
  if (!hireDate) return true
  const hire = new Date(hireDate)
  return hire <= new Date(year, 2, 31) // antes de 31/março
}

/**
 * Avaliação semestral de bônus individual:
 *
 * JULHO (mês 7, ano corrente) — avaliação intermediária
 *   • Binary: resultado satisfatório = 100, não satisfatório = 0
 *   • Desbloqueia 50% do bônus individual para antecipação de agosto
 *   • Default (sem registro): assume satisfatório (provisiona máximo)
 *
 * JANEIRO (mês 1, ano+1) — avaliação final
 *   • Score 0–100: percentual de desempenho dos outros 50%
 *   • Default (sem registro): assume 100% (provisiona máximo)
 */
function getIndividualFactors(
  performances: MonthlyPerformance[],
  employeeId: string,
  year: number
): { julyPassed: boolean; janScore: number; avgIndividual: number } {
  const julyPerf = performances.find(
    p => p.employee_id === employeeId && p.year === year && p.month === 7
  )
  const janPerf = performances.find(
    p => p.employee_id === employeeId && p.year === year + 1 && p.month === 1
  )

  // Se não há registro: provisiona o máximo (conservador para o financeiro)
  const julyPassed = julyPerf ? julyPerf.individual_performance_percentage > 0 : true
  const janScore = janPerf ? janPerf.individual_performance_percentage / 100 : 1

  // avgIndividual para exibição: média ponderada dos dois semestres
  const julFactor = julyPassed ? 1 : 0
  const avgIndividual = (julFactor * 50 + janScore * 100 * 50) / 100

  return { julyPassed, janScore, avgIndividual }
}

export function calculateBonus(
  employee: Employee,
  scenario: Scenario,
  performances: MonthlyPerformance[],
  currentMonth: number = new Date().getMonth() + 1,
  year: number = new Date().getFullYear()
): BonusCalculation {
  const eligible = isGenerallyEligible(employee.hire_date, year)
  const proportionalFactor = eligible ? getProportionalFactor(employee.hire_date, year) : 0

  const companyBonusSalaries = getCompanyBonusSalaries(scenario.company_goal_percentage)
  const companyBonus = companyBonusSalaries * employee.monthly_salary * proportionalFactor

  // Bônus individual: semestral (julho 50% + janeiro 50%)
  const { julyPassed, janScore, avgIndividual } = getIndividualFactors(performances, employee.id, year)
  const julHalf = julyPassed ? 0.5 : 0
  const janHalf = janScore * 0.5
  const individualBonus =
    employee.individual_bonus_months * employee.monthly_salary * (julHalf + janHalf) * proportionalFactor

  const totalAnnualBonus = companyBonus + individualBonus
  const monthlyProvision = totalAnnualBonus / 12

  // Agosto: 50% do bônus individual SE resultado de julho for satisfatório
  const augustEligibleByDate = isAugustEligibleByHireDate(employee.hire_date, year)
  const isAugustEligible =
    augustEligibleByDate &&
    employee.august_eligible &&
    employee.individual_bonus_months > 0 &&
    julyPassed

  // Antecipação de agosto = apenas o 1º semestre do bônus individual (50%)
  const augustPayment = isAugustEligible
    ? employee.individual_bonus_months * employee.monthly_salary * 0.5 * proportionalFactor
    : 0

  const februaryPayment = totalAnnualBonus - augustPayment
  const accumulatedProvision = monthlyProvision * currentMonth

  return {
    employee,
    scenario,
    avgIndividualPerformance: avgIndividual,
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

/**
 * Returns an array of 12 monthly provision values, correctly reflecting:
 * - 0 for months before hire date
 * - Partial value for the hire month (proportional to days worked)
 * - Full monthly provision for months after hire
 */
export function calculateMonthlyProvisions(
  employee: Employee,
  scenario: Scenario,
  performances: MonthlyPerformance[],
  year: number
): number[] {
  if (!isGenerallyEligible(employee.hire_date, year)) {
    return new Array(12).fill(0)
  }

  const companyBonusSalaries = getCompanyBonusSalaries(scenario.company_goal_percentage)
  const companyBonus = companyBonusSalaries * employee.monthly_salary
  const { julyPassed, janScore } = getIndividualFactors(performances, employee.id, year)
  const julHalf = julyPassed ? 0.5 : 0
  const janHalf = janScore * 0.5
  const individualBonus = employee.individual_bonus_months * employee.monthly_salary * (julHalf + janHalf)
  const fullMonthlyProvision = (companyBonus + individualBonus) / 12

  return MONTHS.map((_, i) => {
    const month = i + 1

    if (!employee.hire_date) return fullMonthlyProvision

    const hire = new Date(employee.hire_date)
    const hireYear = hire.getFullYear()
    const hireMonth = hire.getMonth() + 1

    if (hireYear > year || (hireYear === year && hireMonth > month)) return 0

    if (hireYear === year && hireMonth === month) {
      const daysInMonth = new Date(year, month, 0).getDate()
      const daysWorked = daysInMonth - hire.getDate() + 1
      return fullMonthlyProvision * (daysWorked / daysInMonth)
    }

    return fullMonthlyProvision
  })
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`
}

export const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]
