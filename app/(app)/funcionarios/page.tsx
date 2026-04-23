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
    supabase
      .from('employees')
      .select('*, company:companies(*)')
      .order('name'),
    supabase.from('companies').select('*').order('name'),
  ])

  const allEmployees = (employees || []) as Employee[]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Funcionários</h1>
          <p className="text-gray-500 mt-1">Gerencie os funcionários e suas políticas de bônus</p>
        </div>
        <NewEmployeeDialog companies={companies || []} />
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">
            {allEmployees.length} funcionário{allEmployees.length !== 1 ? 's' : ''} cadastrado{allEmployees.length !== 1 ? 's' : ''}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">Nome</th>
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">Empresa</th>
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">Cargo</th>
                  <th className="text-right py-3 pr-4 font-medium text-gray-500">Salário</th>
                  <th className="text-center py-3 pr-4 font-medium text-gray-500">Bônus (sal.)</th>
                  <th className="text-center py-3 pr-4 font-medium text-gray-500">Ind./Empresa</th>
                  <th className="text-center py-3 pr-4 font-medium text-gray-500">Agosto</th>
                  <th className="text-center py-3 pr-4 font-medium text-gray-500">Status</th>
                  <th className="text-right py-3 font-medium text-gray-500">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {allEmployees.map(emp => (
                  <tr key={emp.id} className={`hover:bg-gray-50 ${!emp.active ? 'opacity-50' : ''}`}>
                    <td className="py-3 pr-4 font-medium">{emp.name}</td>
                    <td className="py-3 pr-4 text-gray-600">
                      {(emp.company as { name: string } | undefined)?.name ?? '—'}
                    </td>
                    <td className="py-3 pr-4 text-gray-500">{emp.role || '—'}</td>
                    <td className="py-3 pr-4 text-right">{formatCurrency(emp.monthly_salary)}</td>
                    <td className="py-3 pr-4 text-center">
                      <Badge variant="outline">{emp.total_bonus_months} sal.</Badge>
                    </td>
                    <td className="py-3 pr-4 text-center text-xs text-gray-500">
                      {emp.individual_bonus_months} ind. / {emp.company_bonus_months} emp.
                    </td>
                    <td className="py-3 pr-4 text-center">
                      {emp.august_eligible ? (
                        <Badge variant="secondary" className="text-xs">Sim</Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs text-gray-400">Não</Badge>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-center">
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
                    <td colSpan={9} className="py-12 text-center text-gray-400">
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
