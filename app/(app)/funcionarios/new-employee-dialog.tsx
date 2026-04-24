'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { Plus, Info } from 'lucide-react'
import type { Company } from '@/lib/types'

type Props = { companies: Company[] }

const BONUS_OPTIONS = ['0', '0.5', '1', '1.5', '2', '2.5', '3']

export function NewEmployeeDialog({ companies }: Props) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const [form, setForm] = useState({
    name: '',
    role: '',
    company_id: '',
    monthly_salary: '',
    hire_date: '',
    contract_type: 'CLT',
    total_bonus_months: '3',
    individual_bonus_months: '1',
    company_bonus_months: '2',
    august_eligible: 'true',
    notes: '',
  })

  function handleChange(key: string, value: string) {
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

  function applyCompanyDefaults(companyId: string) {
    const company = companies.find(c => c.id === companyId)
    if (!company) return
    // Rocket: sem bônus individual (só empresa)
    if (company.name === 'ROCKET') {
      setForm(prev => ({
        ...prev,
        company_id: companyId,
        total_bonus_months: '2',
        individual_bonus_months: '0',
        company_bonus_months: '2',
        august_eligible: 'false',
      }))
    } else {
      setForm(prev => ({
        ...prev,
        company_id: companyId,
        total_bonus_months: '3',
        individual_bonus_months: '1',
        company_bonus_months: '2',
        august_eligible: 'true',
      }))
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.company_id) { toast.error('Selecione a empresa'); return }

    const ind = parseFloat(form.individual_bonus_months)
    const comp = parseFloat(form.company_bonus_months)
    const total = parseFloat(form.total_bonus_months)
    if (Math.abs(ind + comp - total) > 0.01) {
      toast.error(`Individual (${ind}) + Empresa (${comp}) deve somar ${total}`)
      return
    }

    setLoading(true)
    const { error } = await supabase.from('employees').insert({
      name: form.name,
      role: form.role || null,
      company_id: form.company_id,
      monthly_salary: parseFloat(form.monthly_salary),
      hire_date: form.hire_date || null,
      contract_type: form.contract_type,
      total_bonus_months: total,
      individual_bonus_months: ind,
      company_bonus_months: comp,
      august_eligible: form.august_eligible === 'true',
      notes: form.notes || null,
    })
    setLoading(false)
    if (error) { toast.error('Erro: ' + error.message); return }

    toast.success('Funcionário cadastrado!')
    setOpen(false)
    setForm({
      name: '', role: '', company_id: '', monthly_salary: '', hire_date: '',
      contract_type: 'CLT', total_bonus_months: '3', individual_bonus_months: '1',
      company_bonus_months: '2', august_eligible: 'true', notes: '',
    })
    router.refresh()
  }

  const ind = parseFloat(form.individual_bonus_months) || 0
  const comp = parseFloat(form.company_bonus_months) || 0
  const total = parseFloat(form.total_bonus_months) || 0
  const sumOk = Math.abs(ind + comp - total) <= 0.01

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
              <Input value={form.name} onChange={e => handleChange('name', e.target.value)} required />
            </div>

            <div className="space-y-1">
              <Label>Cargo</Label>
              <Input value={form.role} onChange={e => handleChange('role', e.target.value)} placeholder="Ex: Analista" />
            </div>

            <div className="space-y-1">
              <Label>Empresa *</Label>
              <Select value={form.company_id} onValueChange={v => applyCompanyDefaults(v ?? '')}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {companies.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Salário Mensal (R$) *</Label>
              <Input
                type="number" min="0" step="0.01"
                value={form.monthly_salary}
                onChange={e => handleChange('monthly_salary', e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <Label>Data de Admissão</Label>
              <Input
                type="date"
                value={form.hire_date}
                onChange={e => handleChange('hire_date', e.target.value)}
              />
              <p className="text-xs text-gray-400">Usada para elegibilidade de agosto e proporcionalidade</p>
            </div>

            <div className="space-y-1">
              <Label>Modalidade</Label>
              <Select value={form.contract_type} onValueChange={v => handleChange('contract_type', v ?? 'CLT')}>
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
                  <Label>Total de Salários de Bônus</Label>
                  <Select value={form.total_bonus_months} onValueChange={v => handleChange('total_bonus_months', v ?? '3')}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 salário</SelectItem>
                      <SelectItem value="2">2 salários</SelectItem>
                      <SelectItem value="3">3 salários</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label>Sal. p/ Meta Empresa (max)</Label>
                  <Select value={form.company_bonus_months} onValueChange={v => handleChange('company_bonus_months', v ?? '2')}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {BONUS_OPTIONS.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label>Sal. p/ Desempenho Individual</Label>
                  <Select value={form.individual_bonus_months} onValueChange={v => handleChange('individual_bonus_months', v ?? '1')}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {BONUS_OPTIONS.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-400">0 para Rocket (sem bônus individual)</p>
                </div>

                <div className="space-y-1">
                  <Label>Elegível para Agosto?</Label>
                  <Select value={form.august_eligible} onValueChange={v => handleChange('august_eligible', v ?? 'true')}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Sim (50% do bônus ind.)</SelectItem>
                      <SelectItem value="false">Não</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className={`mt-2 flex items-center gap-2 text-xs ${sumOk ? 'text-green-600' : 'text-red-500'}`}>
                <Info className="h-3 w-3" />
                Empresa ({comp}) + Individual ({ind}) = {(comp + ind).toFixed(1)} sal.
                {!sumOk && ` (deve somar ${total})`}
              </div>
            </div>

            <div className="col-span-2 space-y-1">
              <Label>Observações</Label>
              <Input value={form.notes} onChange={e => handleChange('notes', e.target.value)} placeholder="Exceções ou notas" />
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
