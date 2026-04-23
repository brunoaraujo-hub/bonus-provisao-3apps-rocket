'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Scenario } from '@/lib/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { toast } from 'sonner'
import { Pencil, Check, X } from 'lucide-react'

export function ScenarioCard({ scenario }: { scenario: Scenario }) {
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: scenario.name,
    description: scenario.description || '',
    company_goal_percentage: String(scenario.company_goal_percentage),
    color: scenario.color,
  })
  const router = useRouter()
  const supabase = createClient()

  async function handleSave() {
    setLoading(true)
    const { error } = await supabase
      .from('scenarios')
      .update({
        name: form.name,
        description: form.description || null,
        company_goal_percentage: parseFloat(form.company_goal_percentage),
        color: form.color,
      })
      .eq('id', scenario.id)
    setLoading(false)
    if (error) { toast.error(error.message); return }
    toast.success('Cenário atualizado!')
    setEditing(false)
    router.refresh()
  }

  async function setActive() {
    // Deactivate all, then activate this one
    await supabase.from('scenarios').update({ is_active: false }).neq('id', '')
    await supabase.from('scenarios').update({ is_active: true }).eq('id', scenario.id)
    toast.success(`Cenário "${scenario.name}" ativado`)
    router.refresh()
  }

  if (editing) {
    return (
      <Card className="border-2 shadow-sm" style={{ borderColor: form.color }}>
        <CardHeader className="pb-3">
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Nome</Label>
              <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Descrição</Label>
              <Input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">% Meta da Empresa (0–100)</Label>
              <Input
                type="number" min="0" max="100" step="1"
                value={form.company_goal_percentage}
                onChange={e => setForm(p => ({ ...p, company_goal_percentage: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Cor</Label>
              <div className="flex gap-2">
                {['#EF4444','#F59E0B','#10B981','#3B82F6','#8B5CF6'].map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm(p => ({ ...p, color: c }))}
                    className="w-7 h-7 rounded-full border-2 transition-transform hover:scale-110"
                    style={{
                      backgroundColor: c,
                      borderColor: form.color === c ? 'black' : 'transparent',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Button size="sm" onClick={handleSave} disabled={loading}>
              <Check className="h-3 w-3 mr-1" />Salvar
            </Button>
            <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
              <X className="h-3 w-3 mr-1" />Cancelar
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={`border-0 shadow-sm ${scenario.is_active ? 'ring-2 ring-offset-1' : ''}`} style={scenario.is_active ? { '--tw-ring-color': scenario.color } as React.CSSProperties : {}}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle
              className="text-lg flex items-center gap-2"
              style={{ color: scenario.color }}
            >
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: scenario.color }} />
              {scenario.name}
            </CardTitle>
            <p className="text-sm text-gray-500 mt-1">{scenario.description}</p>
          </div>
          <div className="flex items-center gap-1">
            {scenario.is_active && <Badge style={{ backgroundColor: scenario.color }}>Ativo</Badge>}
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-500">Meta da empresa</span>
            <span className="font-bold" style={{ color: scenario.color }}>
              {scenario.company_goal_percentage}%
            </span>
          </div>
          <Progress value={scenario.company_goal_percentage} className="h-2" />
        </div>
        {!scenario.is_active && (
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={setActive}
            style={{ borderColor: scenario.color, color: scenario.color }}
          >
            Definir como padrão
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
