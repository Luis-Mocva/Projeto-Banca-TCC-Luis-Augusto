import type { ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonColor = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light' | 'dark'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: ButtonColor | `outline-${ButtonColor}` | 'link'
  size?: 'sm' | 'lg'
}

export default function Button({ children, variant = 'primary', size, type = 'button', className, ...props }: ButtonProps) {
  return (
    <button {...props} type={type} className={['btn', `btn-${variant}`, size && `btn-${size}`, className].filter(Boolean).join(' ')}>
      {children}
    </button>
  )
}
