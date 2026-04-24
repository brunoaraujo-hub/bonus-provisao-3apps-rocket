'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Employee, SalaryHistory } from '@/lib/types'
import { formatCurrency } from '@/lib/calculations'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Plus, Trash2, TrendingUp, TrendingDown, Minus } from 'lucide-react'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  employee: Employee
  history: SalaryHistory[]
}

export function SalaryHistoryDialog({ open, onOpenChange, employee, history }: Props) {
  const router = useRouter()
  const supabase = createClient()

  const [form, setForm] = useState({ effective_date: '', monthly_salary: '', notes: '' })
  const [saving, setSaving] = useState(false)

  // Sort history descending by date for display
  const sorted = [...history]
    .filter(h => h.employee_id === employee.id)
    .sort((a, b) => b.effective_date.localeCompare(a.effective_date))

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!form.effective_date || !form.monthly_salary) {
      toast.error('Preencha data e salário')
      return
    }
    setSaving(true)
    const { error } = await supabase.from('salary_history').upsert(
      {
        employee_id:    employee.id,
        effective_date: form.effective_date,
        monthly_salary: parseFloat(form.monthly_salary),
        notes:          form.notes || null,
      },
      { onConflict: 'employee_id,effective_date' }
    )
    setSaving(false)
    if (error) { toast.error(error.message); return }
    toast.success('Registro salvo!')
    setForm({ effective_date: '', monthly_salary: '', notes: '' })
    router.refresh()
  }

  async function handleDelete(id: string) {
    const { error } = await supabase.from('salary_history').delete().eq('id', id)
    if (error) { toast.error(error.message); return }
    toast.success('Removido')
    router.refresh()
  }

  function trendIcon(current: number, previous: number | undefined) {
    if (previous === undefined) return null
    if (current > previous) return <TrendingUp className="h-3.5 w-3.5 text-green-500" />
    if (current < previous) return <TrendingDown className="h-3.5 w-3.5 text-red-500" />
    return <Minus className="h-3.5 w-3.5 text-gray-400" />
  }

  function deltaBadge(current: number, previous: number | undefined) {
    if (previous === undefined) return null
    const diff = current - previous
    const pct  = ((diff / previous) * 100).toFixed(1)
    const color = diff > 0 ? 'text-green-700 bg-green-50' : diff < 0 ? 'text-red-700 bg-red-50' : 'text-gray-500 bg-gray-50'
    return (
      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${color}`}>
        {diff > 0 ? '+' : ''}{formatCurrency(diff)} ({diff > 0 ? '+' : ''}{pct}%)
      </span>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Histórico de Salário</DialogTitle>
          <DialogDescription>
            {employee.name} · Salário atual: {formatCurrency(employee.monthly_salary)}
          </DialogDescription>
        </DialogHeader>

        {/* Timeline */}
        <div className="space-y-2 mt-2">
          {sorted.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-4">
              Nenhum histórico registrado. O salário atual ({formatCurrency(employee.monthly_salary)}) será usado para o ano inteiro.
            </p>
          )}
          {sorted.map((entry, idx) => {
            const prevEntry = sorted[idx + 1]
            const prevSalary = prevEntry?.monthly_salary
            const date = new Date(entry.effective_date + 'T00:00:00').toLocaleDateString('pt-BR')
            return (
              <div key={entry.id} className="flex items-start gap-3 p-3 rounded-lg border bg-gray-50 hover:bg-white transition-colors">
                <div className="flex-shrink-0 mt-0.5">
                  {trendIcon(entry.monthly_salary, prevSalary)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold">{formatCurrency(entry.monthly_salary)}</span>
                    {deltaBadge(entry.monthly_salary, prevSalary)}
                    {idx === 0 && <Badge variant="secondary" className="text-xs">mais recente</Badge>}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">A partir de {date}</p>
                  {entry.notes && <p className="text-xs text-gray-400 mt-0.5 italic">{entry.notes}</p>}
                </div>
                <button
                  onClick={() => handleDelete(entry.id)}
                  className="flex-shrink-0 p-1 text-gray-400 hover:text-red-500 transition-colors"
                  title="Remover"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )
          })}
        </div>

        {/* Add form */}
        <form onSubmit={handleAdd} className="border-t pt-4 mt-2 space-y-3">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Registrar aumento/alteração</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Data de vigência *</Label>
              <Input
                type="date"
                value={form.effective_date}
                onChange={e => setForm(p => ({ ...p, effective_date: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Novo salário mensal (R$) *</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="0,00"
                value={form.monthly_salary}
                onChange={e => setForm(p => ({ ...p, monthly_salary: e.target.value }))}
                required
              />
            </div>
            <div className="col-span-2 space-y-1">
              <Label className="text-xs">Observação (opcional)</Label>
              <Input
                placeholder="Ex: Promoção, reajuste anual…"
                value={form.notes}
                onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
              />
            </div>
          </div>
          {form.monthly_salary && (
            <p className="text-xs text-gray-500">
              Diferença em relação ao salário atual:{' '}
              <span className={parseFloat(form.monthly_salary) >= employee.monthly_salary ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                {parseFloat(form.monthly_salary) >= employee.monthly_salary ? '+' : ''}
                {formatCurrency(parseFloat(form.monthly_salary) - employee.monthly_salary)}
              </span>
            </p>
          )}
          <Button type="submit" className="w-full" disabled={saving}>
            <Plus className="h-4 w-4 mr-2" />
            {saving ? 'Salvando…' : 'Registrar alteração salarial'}
          </Button>
        </form>

        <p className="text-xs text-gray-400 mt-2">
          * O bônus será calculado proporcionalmente ao período de cada salário dentro do ano, ponderado por dia.
        </p>
      </DialogContent>
    </Dialog>
  )
}
