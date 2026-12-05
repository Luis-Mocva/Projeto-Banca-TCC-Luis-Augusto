import { useId } from 'react'
import type { ReactNode } from 'react'

interface FieldAttributes {
  id: string
  className: string
  'aria-invalid': true | undefined
  'aria-describedby': string | undefined
}

interface FormFieldProps {
  id?: string
  label: string
  error?: string
  describedBy?: string
  controlClass?: string
  children: (attributes: FieldAttributes) => ReactNode
}

export default function FormField({
  id, label, error, describedBy, controlClass = 'form-control', children,
}: FormFieldProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const errorId = error ? `${fieldId}-error` : undefined

  return (
    <div>
      <label className="form-label" htmlFor={fieldId}>{label}</label>
      {children({
        id: fieldId,
        className: error ? `${controlClass} is-invalid` : controlClass,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': [describedBy, errorId].filter(Boolean).join(' ') || undefined,
      })}
      {error && <div className="invalid-feedback" id={errorId}>{error}</div>}
    </div>
  )
}
