export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import type { Employee, SalaryHistory } from '@/lib/types'
import { NewEmployeeDialog } from './new-employee-dialog'
import { FuncionariosClient } from './funcionarios-client'

export default async function FuncionariosPage() {
  const supabase = await createClient()

  const [{ data: employees }, { data: companies }, { data: salaryHistory }] = await Promise.all([
    supabase.from('employees').select('*, company:companies(*)').order('name'),
    supabase.from('companies').select('*').order('name'),
    supabase.from('salary_history').select('*').order('effective_date'),
  ])

  const allEmployees   = (employees    || []) as Employee[]
  const allHistory     = (salaryHistory || []) as SalaryHistory[]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Funcionários</h1>
          <p className="text-gray-500 mt-1">Gerencie colaboradores e suas políticas de bônus</p>
        </div>
        <NewEmployeeDialog companies={companies || []} />
      </div>

      <FuncionariosClient
        employees={allEmployees}
        companies={companies || []}
        salaryHistory={allHistory}
      />
    </div>
  )
}
