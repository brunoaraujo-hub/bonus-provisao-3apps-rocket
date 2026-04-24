import type { Employee, Scenario, MonthlyPerformance, BonusCalculation, SalaryHistory } from './types'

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
  const hire = new Date(hireDate + 'T00:00:00')
  if (hire.getFullYear() < year) return 1
  if (hire.getFullYear() > year) return 0
  const endOfYear = new Date(year, 11, 31)
  const totalDays = 365
  const workedDays = Math.round((endOfYear.getTime() - hire.getTime()) / 86400000) + 1
  return Math.min(1, Math.max(0, workedDays / totalDays))
}

function isGenerallyEligible(hireDate: string | null, year: number): boolean {
  if (!hireDate) return true
  const hire = new Date(hireDate + 'T00:00:00')
  return hire <= new Date(year, 8, 30) // antes de 30/setembro
}

function isAugustEligibleByHireDate(hireDate: string | null, year: number): boolean {
  if (!hireDate) return true
  const hire = new Date(hireDate + 'T00:00:00')
  return hire <= new Date(year, 2, 31) // antes de 31/março
}

/**
 * Builds an ordered list of salary periods for a given year.
 * Uses salary_history entries sorted by effective_date, falling back to
 * employee.monthly_salary when no history exists before a given date.
 */
function buildSalaryPeriods(
  employeeId: string,
  currentSalary: number,
  salaryHistory: SalaryHistory[],
  year: number
): Array<{ start: Date; end: Date; salary: number }> {
  const yearStart = new Date(year, 0, 1)
  const yearEnd   = new Date(year, 11, 31)

  const history = salaryHistory
    .filter(h => h.employee_id === employeeId)
    .sort((a, b) => a.effective_date.localeCompare(b.effective_date))

  // Salary active at Jan 1 = most recent entry at or before Jan 1
  const salaryAtYearStart =
    history.filter(h => new Date(h.effective_date + 'T00:00:00') <= yearStart).slice(-1)[0]
      ?.monthly_salary ?? currentSalary

  // Changes that happen during the year (after Jan 1, up to Dec 31)
  const changesThisYear = history.filter(h => {
    const d = new Date(h.effective_date + 'T00:00:00')
    return d > yearStart && d <= yearEnd
  })

  const periods: Array<{ start: Date; end: Date; salary: number }> = []
  let current     = yearStart
  let currentSal  = salaryAtYearStart

  for (const change of changesThisYear) {
    const d = new Date(change.effective_date + 'T00:00:00')
    periods.push({ start: current, end: new Date(d.getTime() - 86400000), salary: currentSal })
    current    = d
    currentSal = change.monthly_salary
  }
  periods.push({ start: current, end: yearEnd, salary: currentSal })

  return periods
}

/**
 * Returns the day-weighted average salary for a date range,
 * given a list of salary periods (output of buildSalaryPeriods).
 * If the range has no overlap with any period, returns 0.
 */
function getWeightedSalaryForRange(
  rangeStart: Date,
  rangeEnd:   Date,
  periods:    Array<{ start: Date; end: Date; salary: number }>
): number {
  let totalWeighted = 0
  let totalDays     = 0

  for (const p of periods) {
    const overlapStart = rangeStart > p.start ? rangeStart : p.start
    const overlapEnd   = rangeEnd   < p.end   ? rangeEnd   : p.end
    if (overlapStart > overlapEnd) continue
    const days = Math.round((overlapEnd.getTime() - overlapStart.getTime()) / 86400000) + 1
    totalWeighted += p.salary * days
    totalDays     += days
  }

  return totalDays > 0 ? totalWeighted / totalDays : 0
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

  const julyPassed = julyPerf ? julyPerf.individual_performance_percentage > 0 : true
  const janScore   = janPerf  ? janPerf.individual_performance_percentage / 100 : 1
  const julFactor  = julyPassed ? 1 : 0
  const avgIndividual = (julFactor * 50 + janScore * 100 * 50) / 100

  return { julyPassed, janScore, avgIndividual }
}

export function calculateBonus(
  employee:     Employee,
  scenario:     Scenario,
  performances: MonthlyPerformance[],
  currentMonth: number = new Date().getMonth() + 1,
  year:         number = new Date().getFullYear(),
  salaryHistory: SalaryHistory[] = []
): BonusCalculation {
  const eligible          = isGenerallyEligible(employee.hire_date, year)
  const proportionalFactor = eligible ? getProportionalFactor(employee.hire_date, year) : 0

  // Effective salary: day-weighted average over the worked portion of the year
  let effectiveSalary = employee.monthly_salary
  if (eligible && salaryHistory.length > 0) {
    const hire       = employee.hire_date ? new Date(employee.hire_date + 'T00:00:00') : null
    const periods    = buildSalaryPeriods(employee.id, employee.monthly_salary, salaryHistory, year)
    const rangeStart = (hire && hire.getFullYear() === year) ? hire : new Date(year, 0, 1)
    const rangeEnd   = new Date(year, 11, 31)
    const weighted   = getWeightedSalaryForRange(rangeStart, rangeEnd, periods)
    if (weighted > 0) effectiveSalary = weighted
  }

  const companyBonusSalaries = getCompanyBonusSalaries(scenario.company_goal_percentage)
  const companyBonus = companyBonusSalaries * effectiveSalary * proportionalFactor

  const { julyPassed, janScore, avgIndividual } = getIndividualFactors(performances, employee.id, year)
  const julHalf = julyPassed ? 0.5 : 0
  const janHalf = janScore * 0.5
  const individualBonus =
    employee.individual_bonus_months * effectiveSalary * (julHalf + janHalf) * proportionalFactor

  const totalAnnualBonus = companyBonus + individualBonus
  const monthlyProvision = totalAnnualBonus / 12

  const augustEligibleByDate = isAugustEligibleByHireDate(employee.hire_date, year)
  const isAugustEligible =
    augustEligibleByDate &&
    employee.august_eligible &&
    employee.individual_bonus_months > 0 &&
    julyPassed

  const augustPayment =
    isAugustEligible
      ? employee.individual_bonus_months * effectiveSalary * 0.5 * proportionalFactor
      : 0

  const februaryPayment    = totalAnnualBonus - augustPayment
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
 * Returns an array of 12 monthly provision values.
 * Each month's value is: weighted_salary_for_month × bonus_factor × days_worked_in_month / 365
 * — correctly reflecting hire date (0 before, partial on hire month) and salary changes within the month.
 */
export function calculateMonthlyProvisions(
  employee:     Employee,
  scenario:     Scenario,
  performances: MonthlyPerformance[],
  year:         number,
  salaryHistory: SalaryHistory[] = []
): number[] {
  if (!isGenerallyEligible(employee.hire_date, year)) return new Array(12).fill(0)

  const periods = buildSalaryPeriods(employee.id, employee.monthly_salary, salaryHistory, year)

  const companyBonusSalaries = getCompanyBonusSalaries(scenario.company_goal_percentage)
  const { julyPassed, janScore } = getIndividualFactors(performances, employee.id, year)
  const bonusFactor =
    companyBonusSalaries +
    employee.individual_bonus_months * (julyPassed ? 0.5 : 0) +
    employee.individual_bonus_months * (janScore * 0.5)

  const hire = employee.hire_date ? new Date(employee.hire_date + 'T00:00:00') : null

  return MONTHS.map((_, i) => {
    const month      = i + 1
    const daysInMonth = new Date(year, month, 0).getDate()
    const monthStart  = new Date(year, i, 1)
    const monthEnd    = new Date(year, i, daysInMonth)

    if (hire) {
      const hy = hire.getFullYear()
      const hm = hire.getMonth() + 1

      // Before hire
      if (hy > year || (hy === year && hm > month)) return 0

      // Hire month: partial — only days from hire date to end of month
      if (hy === year && hm === month) {
        const daysWorked = daysInMonth - hire.getDate() + 1
        const salary     = getWeightedSalaryForRange(hire, monthEnd, periods)
        return salary > 0 ? salary * bonusFactor * daysWorked / 365 : 0
      }
    }

    const salary = getWeightedSalaryForRange(monthStart, monthEnd, periods)
    return salary > 0 ? salary * bonusFactor * daysInMonth / 365 : 0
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
