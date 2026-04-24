export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import type { Employee } from '@/lib/types'
import { formatCurrency } from '@/lib/calculations'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { EmployeeActions } from './employee-actions'
import { NewEmployeeDialog } from './new-employee-dialog'

export default async function FuncionariosPage() {
  const supabase = await createClient()

  const [{ data: employees }, { data: companies }] = await Promise.all([
    supabase.from('employees').select('*, company:companies(*)').order('name'),
    supabase.from('companies').select('*').order('name'),
  ])

  const allEmployees = (employees || []) as Employee[]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Funcionários</h1>
          <p className="text-gray-500 mt-1">Gerencie colaboradores e suas políticas de bônus</p>
        </div>
        <NewEmployeeDialog companies={companies || []} />
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">
            {allEmployees.filter(e => e.active).length} ativo{allEmployees.filter(e => e.active).length !== 1 ? 's' : ''} ·{' '}
            {allEmployees.length} total
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 pr-3 font-medium text-gray-500">Nome</th>
                  <th className="text-left py-3 pr-3 font-medium text-gray-500">Empresa</th>
                  <th className="text-left py-3 pr-3 font-medium text-gray-500">Modalidade</th>
                  <th className="text-right py-3 pr-3 font-medium text-gray-500">Salário</th>
                  <th className="text-left py-3 pr-3 font-medium text-gray-500">Admissão</th>
                  <th className="text-center py-3 pr-3 font-medium text-gray-500">Bônus</th>
                  <th className="text-center py-3 pr-3 font-medium text-gray-500">Ind./Emp.</th>
                  <th className="text-center py-3 pr-3 font-medium text-gray-500">Agosto</th>
                  <th className="text-center py-3 pr-3 font-medium text-gray-500">Rateio</th>
                  <th className="text-center py-3 pr-3 font-medium text-gray-500">Status</th>
                  <th className="py-3" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {allEmployees.map(emp => (
                  <tr key={emp.id} className={`hover:bg-gray-50 ${!emp.active ? 'opacity-50' : ''}`}>
                    <td className="py-3 pr-3">
                      <p className="font-medium">{emp.name}</p>
                      {emp.role && <p className="text-xs text-gray-400">{emp.role}</p>}
                    </td>
                    <td className="py-3 pr-3 text-gray-600">
                      {(emp.company as { name: string } | undefined)?.name ?? '—'}
                    </td>
                    <td className="py-3 pr-3">
                      <Badge variant="outline" className="text-xs">{emp.contract_type || 'CLT'}</Badge>
                    </td>
                    <td className="py-3 pr-3 text-right">{formatCurrency(emp.monthly_salary)}</td>
                    <td className="py-3 pr-3 text-gray-500 text-xs">
                      {emp.hire_date
                        ? new Date(emp.hire_date + 'T00:00:00').toLocaleDateString('pt-BR')
                        : '—'}
                    </td>
                    <td className="py-3 pr-3 text-center">
                      <Badge variant="outline">{emp.total_bonus_months} sal.</Badge>
                    </td>
                    <td className="py-3 pr-3 text-center text-xs text-gray-500">
                      {emp.individual_bonus_months} ind. / {emp.company_bonus_months} emp.
                    </td>
                    <td className="py-3 pr-3 text-center">
                      {emp.august_eligible && emp.individual_bonus_months > 0
                        ? <Badge variant="secondary" className="text-xs">Sim</Badge>
                        : <span className="text-xs text-gray-400">—</span>}
                    </td>
                    <td className="py-3 pr-3 text-center">
                      {emp.is_rateado
                        ? <Badge className="text-xs bg-purple-100 text-purple-700 border-purple-200">Rateado</Badge>
                        : <span className="text-xs text-gray-400">—</span>}
                    </td>
                    <td className="py-3 pr-3 text-center">
                      <Badge variant={emp.active ? 'default' : 'outline'}>
                        {emp.active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      <EmployeeActions employee={emp} companies={companies || []} />
                    </td>
                  </tr>
                ))}
                {allEmployees.length === 0 && (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-gray-400">
                      Nenhum funcionário cadastrado. Clique em &ldquo;Novo Funcionário&rdquo; para começar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
