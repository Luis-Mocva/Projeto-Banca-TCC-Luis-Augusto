import type { SelectHTMLAttributes } from 'react'
import FormField from './FormField'

interface SelectOption {
  value: string | number
  label: string
  disabled?: boolean
}

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange' | 'multiple' | 'children'> {
  label: string
  name: string
  value: string | number
  onChange: (value: string) => void
  options: readonly SelectOption[]
  error?: string
}

export default function Select({
  id, label, error, className, options, onChange, 'aria-describedby': describedBy, ...props
}: SelectProps) {
  return (
    <FormField id={id} label={label} error={error} describedBy={describedBy} controlClass="form-select">
      {(field) => (
        <select
          {...props}
          {...field}
          className={[field.className, className].filter(Boolean).join(' ')}
          onChange={(event) => onChange(event.currentTarget.value)}
        >
          {options.map(({ value, label, disabled }) => (
            <option key={value} value={value} disabled={disabled}>{label}</option>
          ))}
        </select>
      )}
    </FormField>
  )
}
