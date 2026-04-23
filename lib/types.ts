export type Company = {
  id: string
  name: string
  created_at: string
}

export type Employee = {
  id: string
  company_id: string
  company?: Company
  name: string
  role: string | null
  monthly_salary: number
  total_bonus_months: number
  individual_bonus_months: number
  company_bonus_months: number
  august_eligible: boolean
  active: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export type Scenario = {
  id: string
  name: string
  description: string | null
  company_goal_percentage: number
  color: string
  is_active: boolean
  created_at: string
}

export type MonthlyPerformance = {
  id: string
  employee_id: string
  employee?: Employee
  year: number
  month: number
  individual_performance_percentage: number
  notes: string | null
  created_at: string
  updated_at: string
}

export type BonusCalculation = {
  employee: Employee
  scenario: Scenario
  avgIndividualPerformance: number
  companyBonus: number
  individualBonus: number
  totalAnnualBonus: number
  monthlyProvision: number
  augustPayment: number
  decemberPayment: number
  accumulatedProvision: number
}
