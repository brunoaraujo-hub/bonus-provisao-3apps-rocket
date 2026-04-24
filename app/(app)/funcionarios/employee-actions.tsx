'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { MoreHorizontal, Pencil, Trash2, ToggleLeft } from 'lucide-react'
import type { Company, Employee } from '@/lib/types'

type Props = { employee: Employee; companies: Company[] }

const BONUS_OPTIONS = ['0', '0.5', '1', '1.5', '2', '2.5', '3']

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
    hire_date: employee.hire_date || '',
    contract_type: employee.contract_type || 'CLT',
    total_bonus_months: String(employee.total_bonus_months),
    individual_bonus_months: String(employee.individual_bonus_months),
    company_bonus_months: String(employee.company_bonus_months),
    august_eligible: String(employee.august_eligible),
    notes: employee.notes || '',
  })

  function set(key: string, value: string) {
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
        hire_date: form.hire_date || null,
        contract_type: form.contract_type,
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
    toast.success('Atualizado!')
    setEditOpen(false)
    router.refresh()
  }

  async function handleToggleActive() {
    await supabase.from('employees').update({ active: !employee.active, updated_at: new Date().toISOString() }).eq('id', employee.id)
    toast.success(employee.active ? 'Inativado' : 'Ativado')
    router.refresh()
  }

  async function handleDelete() {
    if (!confirm(`Excluir ${employee.name}?`)) return
    await supabase.from('employees').delete().eq('id', employee.id)
    toast.success('Removido')
    router.refresh()
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<button className="inline-flex items-center justify-center rounded-md transition-colors hover:bg-accent h-8 w-8 p-0" />}>
          <MoreHorizontal className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4 mr-2" />Editar
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleToggleActive}>
            <ToggleLeft className="h-4 w-4 mr-2" />{employee.active ? 'Inativar' : 'Ativar'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleDelete} className="text-red-600">
            <Trash2 className="h-4 w-4 mr-2" />Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Funcionário</DialogTitle>
            <DialogDescription>{employee.name}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1">
                <Label>Nome *</Label>
                <Input value={form.name} onChange={e => set('name', e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>Cargo</Label>
                <Input value={form.role} onChange={e => set('role', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Empresa</Label>
                <Select value={form.company_id} onValueChange={v => set('company_id', v ?? '')}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {companies.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Salário (R$)</Label>
                <Input type="number" min="0" step="0.01" value={form.monthly_salary} onChange={e => set('monthly_salary', e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>Data de Admissão</Label>
                <Input type="date" value={form.hire_date} onChange={e => set('hire_date', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Modalidade</Label>
                <Select value={form.contract_type} onValueChange={v => set('contract_type', v ?? 'CLT')}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CLT">CLT</SelectItem>
                    <SelectItem value="PJ">PJ</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-2 border-t pt-3">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Política de Bônus</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Total Salários</Label>
                    <Select value={form.total_bonus_months} onValueChange={v => set('total_bonus_months', v ?? '3')}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {['1','2','3'].map(v => <SelectItem key={v} value={v}>{v} sal.</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Sal. Empresa (max)</Label>
                    <Select value={form.company_bonus_months} onValueChange={v => set('company_bonus_months', v ?? '2')}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{BONUS_OPTIONS.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Sal. Individual</Label>
                    <Select value={form.individual_bonus_months} onValueChange={v => set('individual_bonus_months', v ?? '1')}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{BONUS_OPTIONS.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Elegível Agosto?</Label>
                    <Select value={form.august_eligible} onValueChange={v => set('august_eligible', v ?? 'true')}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true">Sim</SelectItem>
                        <SelectItem value="false">Não</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="col-span-2 space-y-1">
                <Label>Observações</Label>
                <Input value={form.notes} onChange={e => set('notes', e.target.value)} />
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
