import type { ReactNode } from 'react'
import type { BootstrapVariant } from './variants'

interface BadgeProps {
  children: ReactNode
  variant?: BootstrapVariant
}

export default function Badge({ children, variant = 'secondary' }: BadgeProps) {
  return <span className={`badge text-bg-${variant}`}>{children}</span>
}
