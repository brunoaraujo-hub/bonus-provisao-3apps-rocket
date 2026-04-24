'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export type SelectOption = { value: string; label: string }

type Props = {
  value: string
  options: SelectOption[]
  onChange: (v: string) => void
  placeholder?: string
  className?: string
}

export function FieldSelect({ value, options, onChange, placeholder = 'Selecione', className }: Props) {
  const label = options.find(o => o.value === value)?.label ?? placeholder

  return (
    <Select value={value} onValueChange={v => onChange(v ?? '')}>
      <SelectTrigger className={className ?? 'w-full'}>
        <SelectValue>{label}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map(o => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
