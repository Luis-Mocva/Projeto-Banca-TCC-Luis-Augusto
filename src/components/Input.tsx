import type { InputHTMLAttributes } from 'react'
import FormField from './FormField'

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  label: string
  name: string
  type?: 'text' | 'email' | 'password' | 'number' | 'date' | 'time' | 'datetime-local' | 'search' | 'url' | 'tel'
  value: string | number
  onChange: (value: string) => void
  error?: string
}

export default function Input({
  id, label, error, className, type = 'text', onChange, 'aria-describedby': describedBy, ...props
}: InputProps) {
  return (
    <FormField id={id} label={label} error={error} describedBy={describedBy}>
      {(field) => (
        <input
          {...props}
          {...field}
          type={type}
          className={[field.className, className].filter(Boolean).join(' ')}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      )}
    </FormField>
  )
}
