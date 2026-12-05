import type { InputHTMLAttributes } from 'react'
import FormField from './FormField'

interface FileInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'defaultValue' | 'onChange' | 'multiple'> {
  label: string
  onChange: (file: File | null) => void
  error?: string
}

export default function FileInput({
  id, label, error, className, onChange, 'aria-describedby': describedBy, ...props
}: FileInputProps) {
  return (
    <FormField id={id} label={label} error={error} describedBy={describedBy}>
      {(field) => (
        <input
          {...props}
          {...field}
          type="file"
          className={[field.className, className].filter(Boolean).join(' ')}
          onChange={(event) => onChange(event.currentTarget.files?.item(0) ?? null)}
        />
      )}
    </FormField>
  )
}
