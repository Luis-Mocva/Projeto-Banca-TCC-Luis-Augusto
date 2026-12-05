import type { TextareaHTMLAttributes } from 'react'
import FormField from './FormField'

interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'> {
  label: string
  name: string
  value: string
  onChange: (value: string) => void
  error?: string
}

export default function TextArea({
  id, label, error, className, rows = 3, onChange, 'aria-describedby': describedBy, ...props
}: TextAreaProps) {
  return (
    <FormField id={id} label={label} error={error} describedBy={describedBy}>
      {(field) => (
        <textarea
          {...props}
          {...field}
          rows={rows}
          className={[field.className, className].filter(Boolean).join(' ')}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      )}
    </FormField>
  )
}
