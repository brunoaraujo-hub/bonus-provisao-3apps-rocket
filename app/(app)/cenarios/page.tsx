export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import type { Scenario } from '@/lib/types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScenarioCard } from './scenario-card'

export default async function CenariosPage() {
  const supabase = await createClient()
  const { data: scenarios } = await supabase
    .from('scenarios')
    .select('*')
    .order('company_goal_percentage')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Cenários</h1>
        <p className="text-gray-500 mt-1">Selecione o cenário ativo para simulação no dashboard</p>
      </div>

      {/* Tabela de tiers */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Tabela de Bônus por Meta da Empresa (3APPS)</CardTitle>
          <CardDescription>Conforme Seção 5 da Política de Bônus — os tiers são fixos</CardDescription>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 font-medium text-gray-500">Atingimento da meta</th>
                <th className="text-right py-2 font-medium text-gray-500">Salários de bônus empresa</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              <tr><td className="py-2 text-red-600">Abaixo de 80%</td><td className="py-2 text-right font-bold">0</td></tr>
              <tr><td className="py-2 text-amber-600">80% a 99,9%</td><td className="py-2 text-right font-bold">0,5</td></tr>
              <tr><td className="py-2 text-blue-600">100% a 119,9%</td><td className="py-2 text-right font-bold">1</td></tr>
              <tr><td className="py-2 text-green-600">Acima de 120%</td><td className="py-2 text-right font-bold">2</td></tr>
            </tbody>
          </table>
          <p className="text-xs text-gray-400 mt-3">
            Rocket: mesma estrutura de tiers, metas absolutas diferentes e sem bônus individual.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-4">
        {(scenarios || []).map(scenario => (
          <ScenarioCard key={scenario.id} scenario={scenario as Scenario} />
        ))}
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Fórmula de Cálculo</CardTitle>
          <CardDescription>Como o bônus é calculado para cada funcionário</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="bg-slate-50 rounded-lg p-4 font-mono text-xs space-y-1.5">
            <p className="text-gray-400">// Meta empresa → tier → salários</p>
            <p>salários_empresa = tier(atingimento%) → 0 | 0,5 | 1 | 2</p>
            <p>bônus_empresa = salários_empresa × salário_mensal × fator_proporcional</p>
            <p className="mt-2 text-gray-400">// Individual (0 para Rocket)</p>
            <p>bônus_individual = (performance_ind%) × sal_ind_max × salário × fator_prop</p>
            <p className="mt-2 text-blue-600 font-semibold">bônus_anual = bônus_empresa + bônus_individual</p>
            <p className="mt-2 text-gray-400">// Pagamentos</p>
            <p>provisão_mensal = bônus_anual ÷ 12</p>
            <p className="text-amber-600">agosto = 50% × bônus_individual  (se admitido antes de 31/mar)</p>
            <p className="text-green-600">fevereiro = bônus_anual − agosto</p>
            <p className="mt-2 text-gray-400">// Proporcionalidade</p>
            <p>fator_prop = dias_trabalhados ÷ 365  (se admitido no ano base)</p>
          </div>
          <p className="text-xs text-gray-500">
            Exemplo 3APPS — cenário 100%: salário R$10.000, meta atingida (1 sal. empresa),
            performance individual 80%:<br />
            bônus = R$10.000 + (80% × R$10.000) = R$18.000/ano
            | agosto = R$4.000 | fevereiro = R$14.000
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
