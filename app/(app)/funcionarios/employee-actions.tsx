'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { MoreHorizontal, Pencil, Trash2, ToggleLeft } from 'lucide-react'
import type { Company, Employee } from '@/lib/types'

type Props = { employee: Employee; companies: Company[] }

export function EmployeeActions({ employee, companies }: Props) {
  const [editOpen, setEditOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const [form, setForm] = useState({
    name: employee.name,
    role: employee.role || '',
    company_id: employee.company_id,
    monthly_salary: String(employee.monthly_salary),
    total_bonus_months: String(employee.total_bonus_months),
    individual_bonus_months: String(employee.individual_bonus_months),
    company_bonus_months: String(employee.company_bonus_months),
    august_eligible: String(employee.august_eligible),
    notes: employee.notes || '',
  })

  function handleChange(key: string, value: string) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase
      .from('employees')
      .update({
        name: form.name,
        role: form.role || null,
        company_id: form.company_id,
        monthly_salary: parseFloat(form.monthly_salary),
        total_bonus_months: parseFloat(form.total_bonus_months),
        individual_bonus_months: parseFloat(form.individual_bonus_months),
        company_bonus_months: parseFloat(form.company_bonus_months),
        august_eligible: form.august_eligible === 'true',
        notes: form.notes || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', employee.id)
    setLoading(false)
    if (error) { toast.error('Erro: ' + error.message); return }
    toast.success('Funcionário atualizado!')
    setEditOpen(false)
    router.refresh()
  }

  async function handleToggleActive() {
    const { error } = await supabase
      .from('employees')
      .update({ active: !employee.active, updated_at: new Date().toISOString() })
      .eq('id', employee.id)
    if (error) { toast.error(error.message); return }
    toast.success(employee.active ? 'Funcionário inativado' : 'Funcionário ativado')
    router.refresh()
  }

  async function handleDelete() {
    if (!confirm(`Excluir ${employee.name}? Esta ação não pode ser desfeita.`)) return
    const { error } = await supabase.from('employees').delete().eq('id', employee.id)
    if (error) { toast.error(error.message); return }
    toast.success('Funcionário removido')
    router.refresh()
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<button className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground h-8 w-8 p-0" />}>
          <MoreHorizontal className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4 mr-2" />Editar
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleToggleActive}>
            <ToggleLeft className="h-4 w-4 mr-2" />
            {employee.active ? 'Inativar' : 'Ativar'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleDelete} className="text-red-600">
            <Trash2 className="h-4 w-4 mr-2" />Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar Funcionário</DialogTitle>
            <DialogDescription>Atualize os dados de {employee.name}.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1">
                <Label>Nome *</Label>
                <Input value={form.name} onChange={e => handleChange('name', e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>Cargo</Label>
                <Input value={form.role} onChange={e => handleChange('role', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Empresa *</Label>
                <Select value={form.company_id} onValueChange={v => handleChange('company_id', v ?? '')}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {companies.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Salário Mensal (R$) *</Label>
                <Input type="number" min="0" step="0.01" value={form.monthly_salary} onChange={e => handleChange('monthly_salary', e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>Total Salários Bônus</Label>
                <Select value={form.total_bonus_months} onValueChange={v => handleChange('total_bonus_months', v ?? "")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 salário</SelectItem>
                    <SelectItem value="2">2 salários</SelectItem>
                    <SelectItem value="3">3 salários</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Sal. Desempenho Individual</Label>
                <Select value={form.individual_bonus_months} onValueChange={v => handleChange('individual_bonus_months', v ?? "")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['0','0.5','1','1.5','2','2.5','3'].map(v => (
                      <SelectItem key={v} value={v}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Sal. Meta da Empresa</Label>
                <Select value={form.company_bonus_months} onValueChange={v => handleChange('company_bonus_months', v ?? "")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['0','0.5','1','1.5','2','2.5','3'].map(v => (
                      <SelectItem key={v} value={v}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Elegível para Agosto?</Label>
                <Select value={form.august_eligible} onValueChange={v => handleChange('august_eligible', v ?? "")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">Sim</SelectItem>
                    <SelectItem value="false">Não</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1">
                <Label>Observações</Label>
                <Input value={form.notes} onChange={e => handleChange('notes', e.target.value)} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={loading}>{loading ? 'Salvando...' : 'Salvar'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
