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
        <p className="text-gray-500 mt-1">
          Configure os cenários de meta da empresa para simulação de provisão
        </p>
      </div>

      <Card className="border-0 shadow-sm bg-amber-50 border-amber-200">
        <CardContent className="pt-4">
          <p className="text-sm text-amber-800">
            <strong>Como funciona:</strong> Cada cenário define o percentual de cumprimento da meta da empresa.
            O bônus individual é calculado separadamente pela performance de cada funcionário.
            O cenário ativo é usado como padrão no dashboard.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {(scenarios || []).map(scenario => (
          <ScenarioCard key={scenario.id} scenario={scenario as Scenario} />
        ))}
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Fórmula de Cálculo</CardTitle>
          <CardDescription>Como o bônus anual é calculado para cada funcionário</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="bg-slate-50 rounded-lg p-4 font-mono text-xs space-y-1">
            <p>bônus_empresa = salários_empresa × (meta_empresa%) × salário_mensal</p>
            <p>bônus_individual = salários_ind × (performance_ind%) × salário_mensal</p>
            <p className="text-blue-600 font-semibold">bônus_anual = bônus_empresa + bônus_individual</p>
            <p className="mt-2">provisão_mensal = bônus_anual ÷ 12</p>
            <p className="text-amber-600">agosto = 0,5 × salário_mensal (se elegível)</p>
            <p className="text-green-600">dezembro = bônus_anual − agosto</p>
          </div>
          <p className="text-gray-500 text-xs">
            Exemplo: Funcionário com 3 salários de bônus (2 empresa + 1 individual),
            salário R$ 10.000, empresa em 100%, performance individual 80%:
            <br />
            bônus = (2 × 100% × R$10k) + (1 × 80% × R$10k) = R$20k + R$8k = R$28.000/ano
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
