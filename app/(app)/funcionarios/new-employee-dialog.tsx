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
  DialogTrigger,
} from '@/components/ui/dialog'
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
import { Plus } from 'lucide-react'
import type { Company } from '@/lib/types'

type Props = { companies: Company[] }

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
    total_bonus_months: '3',
    individual_bonus_months: '1',
    company_bonus_months: '2',
    august_eligible: 'true',
    notes: '',
  })

  function handleChange(key: string, value: string) {
    setForm(prev => {
      const next = { ...prev, [key]: value }
      // auto-calc company_bonus when individual changes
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
        const ind = parseFloat(next.individual_bonus_months) || 1
        next.company_bonus_months = String(Math.max(0, total - ind))
      }
      return next
    })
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
      total_bonus_months: total,
      individual_bonus_months: ind,
      company_bonus_months: comp,
      august_eligible: form.august_eligible === 'true',
      notes: form.notes || null,
    })

    setLoading(false)
    if (error) { toast.error('Erro ao salvar: ' + error.message); return }

    toast.success('Funcionário cadastrado!')
    setOpen(false)
    setForm({
      name: '', role: '', company_id: '', monthly_salary: '',
      total_bonus_months: '3', individual_bonus_months: '1',
      company_bonus_months: '2', august_eligible: 'true', notes: '',
    })
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Plus className="h-4 w-4 mr-2" />Novo Funcionário
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Novo Funcionário</DialogTitle>
          <DialogDescription>Cadastre um funcionário e sua política de bônus.</DialogDescription>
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
              <Select value={form.company_id} onValueChange={v => handleChange('company_id', v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {companies.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Salário Mensal (R$) *</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.monthly_salary}
                onChange={e => handleChange('monthly_salary', e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Total de Salários de Bônus</Label>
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
              <Label>Salários p/ Desempenho Individual</Label>
              <Select value={form.individual_bonus_months} onValueChange={v => handleChange('individual_bonus_months', v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">0</SelectItem>
                  <SelectItem value="0.5">0,5</SelectItem>
                  <SelectItem value="1">1</SelectItem>
                  <SelectItem value="1.5">1,5</SelectItem>
                  <SelectItem value="2">2</SelectItem>
                  <SelectItem value="2.5">2,5</SelectItem>
                  <SelectItem value="3">3</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Salários p/ Meta da Empresa</Label>
              <Select value={form.company_bonus_months} onValueChange={v => handleChange('company_bonus_months', v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">0</SelectItem>
                  <SelectItem value="0.5">0,5</SelectItem>
                  <SelectItem value="1">1</SelectItem>
                  <SelectItem value="1.5">1,5</SelectItem>
                  <SelectItem value="2">2</SelectItem>
                  <SelectItem value="2.5">2,5</SelectItem>
                  <SelectItem value="3">3</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Elegível para Agosto?</Label>
              <Select value={form.august_eligible} onValueChange={v => handleChange('august_eligible', v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">Sim (50% de 1 salário)</SelectItem>
                  <SelectItem value="false">Não</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Observações</Label>
              <Input value={form.notes} onChange={e => handleChange('notes', e.target.value)} placeholder="Notas opcionais" />
            </div>
          </div>
          <p className="text-xs text-gray-500">
            Ind. + Empresa = {(parseFloat(form.individual_bonus_months) || 0) + (parseFloat(form.company_bonus_months) || 0)} sal.
            (total: {form.total_bonus_months})
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={loading}>{loading ? 'Salvando...' : 'Salvar'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
