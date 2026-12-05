import type { ReactNode } from 'react'

interface CardProps {
  title?: ReactNode
  children: ReactNode
  footer?: ReactNode
}

export default function Card({ title, children, footer }: CardProps) {
  return (
    <div className="card">
      <div className="card-body">
        {title != null && <h2 className="card-title h5">{title}</h2>}
        {children}
      </div>
      {footer != null && <div className="card-footer">{footer}</div>}
    </div>
  )
}
