'use client'

import { useState } from 'react'
import type { Employee } from '@/lib/types'
import type { Company } from '@/lib/types'
import { formatCurrency } from '@/lib/calculations'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { EmployeeActions } from './employee-actions'

export function FuncionariosClient({
  employees,
  companies,
}: {
  employees: Employee[]
  companies: Company[]
}) {
  const [companyFilter, setCompanyFilter] = useState<string>('all')

  const filtered = companyFilter === 'all'
    ? employees
    : employees.filter(e => e.company_id === companyFilter || e.is_rateado)

  const activeCount = filtered.filter(e => e.active).length

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <CardTitle className="text-base">
            {activeCount} ativo{activeCount !== 1 ? 's' : ''} · {filtered.length} total
          </CardTitle>
          <div className="flex rounded-lg border overflow-hidden text-xs">
            <button
              onClick={() => setCompanyFilter('all')}
              className={`px-3 py-1.5 transition-colors ${companyFilter === 'all' ? 'bg-slate-900 text-white' : 'hover:bg-gray-50'}`}
            >
              Todas
            </button>
            {companies.map(c => (
              <button
                key={c.id}
                onClick={() => setCompanyFilter(c.id)}
                className={`px-3 py-1.5 border-l transition-colors ${companyFilter === c.id ? 'bg-slate-900 text-white' : 'hover:bg-gray-50'}`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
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
              {filtered.map(emp => (
                <tr key={emp.id} className={`hover:bg-gray-50 ${!emp.active ? 'opacity-50' : ''}`}>
                  <td className="py-3 pr-3">
                    <p className="font-medium">{emp.name}</p>
                    {emp.role && <p className="text-xs text-gray-400">{emp.role}</p>}
                  </td>
                  <td className="py-3 pr-3 text-gray-600">
                    {(emp.company as { name: string } | undefined)?.name ?? '—'}
                    {emp.is_rateado && companyFilter !== 'all' && (
                      <span className="text-xs text-purple-600 ml-1">(50%)</span>
                    )}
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
                    <EmployeeActions employee={emp} companies={companies} />
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-gray-400">
                    Nenhum funcionário encontrado para este filtro.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
