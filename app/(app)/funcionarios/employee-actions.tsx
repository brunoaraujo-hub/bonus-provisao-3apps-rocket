'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FieldSelect } from '@/components/field-select'
import { toast } from 'sonner'
import { MoreHorizontal, Pencil, Trash2, ToggleLeft, History } from 'lucide-react'
import type { Company, Employee, SalaryHistory } from '@/lib/types'
import { SalaryHistoryDialog } from './salary-history-dialog'

type Props = { employee: Employee; companies: Company[]; salaryHistory: SalaryHistory[] }

const BONUS_OPTIONS = ['0','0.5','1','1.5','2','2.5','3','3.5','4','4.5','5','5.5','6','6.5','7','7.5','8','8.5','9','9.5','10']
  .map(v => ({ value: v, label: v === '0' ? '0 salários' : `${v} salário${parseFloat(v) !== 1 ? 's' : ''}` }))
const TOTAL_OPTIONS = ['1','2','3','4','5','6','7','8','9','10']
  .map(v => ({ value: v, label: `${v} salário${v !== '1' ? 's' : ''}` }))
const SIM_NAO = [{ value: 'true', label: 'Sim' }, { value: 'false', label: 'Não' }]
const MODALIDADE = [{ value: 'CLT', label: 'CLT' }, { value: 'PJ', label: 'PJ' }]

const GROUP_ID = 'group'

export function EmployeeActions({ employee, companies, salaryHistory }: Props) {
  const [editOpen, setEditOpen] = useState(false)
  const [salaryOpen, setSalaryOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const companyOptions = [
    { value: GROUP_ID, label: 'Group' },
    ...companies.map(c => ({ value: c.id, label: c.name })),
  ]

  const [form, setForm] = useState({
    name: employee.name,
    role: employee.role || '',
    // If rateado, show Group in the dropdown
    company_id: employee.is_rateado ? GROUP_ID : employee.company_id,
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

  function selectCompany(id: string) {
    if (id === GROUP_ID) {
      setForm(prev => ({ ...prev, company_id: GROUP_ID, total_bonus_months: '3', individual_bonus_months: '1', company_bonus_months: '2', august_eligible: 'true' }))
      return
    }
    const company = companies.find(c => c.id === id)
    if (!company) { set('company_id', id); return }
    if (company.name === 'ROCKET') {
      setForm(prev => ({ ...prev, company_id: id, total_bonus_months: '2', individual_bonus_months: '0', company_bonus_months: '2', august_eligible: 'false' }))
    } else {
      setForm(prev => ({ ...prev, company_id: id, total_bonus_months: '3', individual_bonus_months: '1', company_bonus_months: '2', august_eligible: 'true' }))
    }
  }

  const isGroup = form.company_id === GROUP_ID

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    // Group maps back to the employee's original company_id (or first company)
    const actualCompanyId = isGroup
      ? (employee.is_rateado ? employee.company_id : (companies[0]?.id ?? employee.company_id))
      : form.company_id

    const { error } = await supabase.from('employees').update({
      name: form.name,
      role: form.role || null,
      company_id: actualCompanyId,
      monthly_salary: parseFloat(form.monthly_salary),
      hire_date: form.hire_date || null,
      contract_type: form.contract_type,
      total_bonus_months: parseFloat(form.total_bonus_months),
      individual_bonus_months: parseFloat(form.individual_bonus_months),
      company_bonus_months: parseFloat(form.company_bonus_months),
      august_eligible: form.august_eligible === 'true',
      is_rateado: isGroup,
      notes: form.notes || null,
      updated_at: new Date().toISOString(),
    }).eq('id', employee.id)
    setLoading(false)
    if (error) { toast.error(error.message); return }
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
    if (!confirm(`Excluir ${employee.name}? Esta ação não pode ser desfeita.`)) return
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
          <DropdownMenuItem onClick={() => setSalaryOpen(true)}>
            <History className="h-4 w-4 mr-2" />Histórico de Salário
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

      <SalaryHistoryDialog
        open={salaryOpen}
        onOpenChange={setSalaryOpen}
        employee={employee}
        history={salaryHistory}
      />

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
                <FieldSelect value={form.company_id} options={companyOptions} onChange={selectCompany} placeholder="Selecione" />
                {isGroup && (
                  <p className="text-xs text-purple-600">Rateado 50% 3APPS + 50% ROCKET</p>
                )}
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
                <FieldSelect value={form.contract_type} options={MODALIDADE} onChange={v => set('contract_type', v)} />
              </div>

              <div className="col-span-2 border-t pt-3">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Política de Bônus</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Total Salários</Label>
                    <FieldSelect value={form.total_bonus_months} options={TOTAL_OPTIONS} onChange={v => set('total_bonus_months', v)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Sal. Empresa (max)</Label>
                    <FieldSelect value={form.company_bonus_months} options={BONUS_OPTIONS} onChange={v => set('company_bonus_months', v)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Sal. Individual</Label>
                    <FieldSelect value={form.individual_bonus_months} options={BONUS_OPTIONS} onChange={v => set('individual_bonus_months', v)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Elegível Agosto?</Label>
                    <FieldSelect value={form.august_eligible} options={SIM_NAO} onChange={v => set('august_eligible', v)} />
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
