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
  hire_date: string | null        // data de admissão
  contract_type: 'CLT' | 'PJ'    // modalidade de contratação
  total_bonus_months: number
  individual_bonus_months: number // 0 para Rocket
  company_bonus_months: number    // max 2 para 3APPS
  august_eligible: boolean        // override manual de elegibilidade
  is_rateado: boolean             // custo/bônus dividido 50% 3APPS + 50% ROCKET
  active: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export type Scenario = {
  id: string
  name: string
  description: string | null
  company_goal_percentage: number // % de atingimento da meta (ex: 105 = 105%)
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
  individual_performance_percentage: number // 0–100%
  notes: string | null
  created_at: string
  updated_at: string
}

export type SalaryHistory = {
  id: string
  employee_id: string
  effective_date: string  // YYYY-MM-DD
  monthly_salary: number
  notes: string | null
  created_at: string
}

export type BonusCalculation = {
  employee: Employee
  scenario: Scenario
  avgIndividualPerformance: number
  companyBonusSalaries: number    // salários pagos pela meta (0, 0.5, 1 ou 2)
  companyBonus: number            // R$
  individualBonus: number         // R$
  totalAnnualBonus: number        // R$
  monthlyProvision: number        // R$
  augustPayment: number           // R$ — 50% do bônus individual
  februaryPayment: number         // R$ — empresa + restante individual
  accumulatedProvision: number    // R$ — até o mês atual
  isAugustEligible: boolean
  proportionalFactor: number      // 0-1, para quem entrou no meio do ano
}
