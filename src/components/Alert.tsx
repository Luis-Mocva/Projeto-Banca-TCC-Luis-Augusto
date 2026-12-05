import type { ReactNode } from 'react'
import type { BootstrapVariant } from './variants'

interface AlertProps {
  children: ReactNode
  variant?: BootstrapVariant
  onClose?: () => void
}

export default function Alert({ children, variant = 'info', onClose }: AlertProps) {
  return (
    <div className={`alert alert-${variant}${onClose ? ' alert-dismissible' : ''}`} role={variant === 'danger' ? 'alert' : 'status'}>
      {children}
      {onClose && <button type="button" className="btn-close" aria-label="Fechar aviso" onClick={onClose} />}
    </div>
  )
}
