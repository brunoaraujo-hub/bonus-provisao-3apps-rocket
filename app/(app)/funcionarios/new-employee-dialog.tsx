'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FieldSelect } from '@/components/field-select'
import { toast } from 'sonner'
import { Plus, Info } from 'lucide-react'
import type { Company } from '@/lib/types'

type Props = { companies: Company[] }

const BONUS_OPTIONS = ['0','0.5','1','1.5','2','2.5','3','3.5','4','4.5','5','5.5','6','6.5','7','7.5','8','8.5','9','9.5','10']
  .map(v => ({ value: v, label: v === '0' ? '0 salários' : `${v} salário${parseFloat(v) !== 1 ? 's' : ''}` }))
const TOTAL_OPTIONS = ['1','2','3','4','5','6','7','8','9','10']
  .map(v => ({ value: v, label: `${v} salário${v !== '1' ? 's' : ''}` }))
const SIM_NAO = [{ value: 'true', label: 'Sim' }, { value: 'false', label: 'Não' }]
const MODALIDADE = [{ value: 'CLT', label: 'CLT' }, { value: 'PJ', label: 'PJ' }]

const GROUP_ID = 'group'

export function NewEmployeeDialog({ companies }: Props) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  // Group option comes first, then real companies sorted as received
  const companyOptions = [
    { value: GROUP_ID, label: 'Group' },
    ...companies.map(c => ({ value: c.id, label: c.name })),
  ]

  const blankForm = {
    name: '', role: '', company_id: '', monthly_salary: '', hire_date: '',
    contract_type: 'CLT', total_bonus_months: '3', individual_bonus_months: '1',
    company_bonus_months: '2', august_eligible: 'true', notes: '',
  }
  const [form, setForm] = useState(blankForm)

  function set(key: string, value: string) {
    setForm(prev => {
      const next = { ...prev, [key]: value }
      if (key === 'individual_bonus_months') {
        const ind = parseFloat(value) || 0
        const total = parseFloat(next.total_bonus_months) || 3
        next.company_bonus_months = String(Math.max(0, total - ind))
      }
      if (key === 'company_bonus_months') {
        const comp = parseFloat(value) || 0
        const total = parseFloat(next.total_bonus_months) || 3
        next.individual_bonus_months = String(Math.max(0, total - comp))
      }
      if (key === 'total_bonus_months') {
        const total = parseFloat(value) || 3
        const ind = Math.min(parseFloat(next.individual_bonus_months) || 1, total)
        next.individual_bonus_months = String(ind)
        next.company_bonus_months = String(Math.max(0, total - ind))
      }
      return next
    })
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

  const ind = parseFloat(form.individual_bonus_months) || 0
  const comp = parseFloat(form.company_bonus_months) || 0
  const total = parseFloat(form.total_bonus_months) || 0
  const sumOk = Math.abs(ind + comp - total) <= 0.01
  const isGroup = form.company_id === GROUP_ID

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.company_id) { toast.error('Selecione a empresa'); return }
    if (!sumOk) { toast.error(`Ind. (${ind}) + Empresa (${comp}) deve somar ${total}`); return }

    // Group maps to first real company; is_rateado is derived from company selection
    const actualCompanyId = isGroup ? (companies[0]?.id ?? '') : form.company_id
    if (!actualCompanyId) { toast.error('Nenhuma empresa cadastrada'); return }

    setLoading(true)
    const { error } = await supabase.from('employees').insert({
      name: form.name, role: form.role || null,
      company_id: actualCompanyId,
      monthly_salary: parseFloat(form.monthly_salary),
      hire_date: form.hire_date || null,
      contract_type: form.contract_type,
      total_bonus_months: total,
      individual_bonus_months: ind,
      company_bonus_months: comp,
      august_eligible: form.august_eligible === 'true',
      is_rateado: isGroup,
      notes: form.notes || null,
    })
    setLoading(false)
    if (error) { toast.error(error.message); return }
    toast.success('Funcionário cadastrado!')
    setOpen(false)
    setForm(blankForm)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Plus className="h-4 w-4 mr-2" />Novo Funcionário
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo Funcionário</DialogTitle>
          <DialogDescription>Dados pessoais e política de bônus.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">

            <div className="col-span-2 space-y-1">
              <Label>Nome *</Label>
              <Input value={form.name} onChange={e => set('name', e.target.value)} required />
            </div>

            <div className="space-y-1">
              <Label>Cargo</Label>
              <Input value={form.role} onChange={e => set('role', e.target.value)} placeholder="Ex: Analista" />
            </div>

            <div className="space-y-1">
              <Label>Empresa *</Label>
              <FieldSelect value={form.company_id} options={companyOptions} onChange={selectCompany} placeholder="Selecione" />
              {isGroup && (
                <p className="text-xs text-purple-600">Bônus rateado 50% 3APPS + 50% ROCKET</p>
              )}
            </div>

            <div className="space-y-1">
              <Label>Salário Mensal (R$) *</Label>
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
                  <Label>Total de Salários</Label>
                  <FieldSelect value={form.total_bonus_months} options={TOTAL_OPTIONS} onChange={v => set('total_bonus_months', v)} />
                </div>
                <div className="space-y-1">
                  <Label>Sal. Meta Empresa (max)</Label>
                  <FieldSelect value={form.company_bonus_months} options={BONUS_OPTIONS} onChange={v => set('company_bonus_months', v)} />
                </div>
                <div className="space-y-1">
                  <Label>Sal. Desempenho Individual</Label>
                  <FieldSelect value={form.individual_bonus_months} options={BONUS_OPTIONS} onChange={v => set('individual_bonus_months', v)} />
                  <p className="text-xs text-gray-400">0 para Rocket</p>
                </div>
                <div className="space-y-1">
                  <Label>Elegível para Agosto?</Label>
                  <FieldSelect value={form.august_eligible} options={SIM_NAO} onChange={v => set('august_eligible', v)} />
                </div>
              </div>
              <div className={`mt-2 flex items-center gap-2 text-xs ${sumOk ? 'text-green-600' : 'text-red-500'}`}>
                <Info className="h-3 w-3" />
                Empresa ({comp}) + Individual ({ind}) = {(comp + ind).toFixed(1)} sal.{!sumOk && ` — deve somar ${total}`}
              </div>
            </div>

            <div className="col-span-2 space-y-1">
              <Label>Observações</Label>
              <Input value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Exceções ou notas" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={loading || !sumOk}>{loading ? 'Salvando...' : 'Salvar'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
