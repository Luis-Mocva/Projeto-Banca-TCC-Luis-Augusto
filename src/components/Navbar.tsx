import type { ReactNode } from 'react'
import MenuLinks from './MenuLinks'
import type { MenuItem } from './MenuLinks'

interface NavbarProps {
  brand?: ReactNode
  items?: readonly MenuItem[]
  actions?: ReactNode
}

export default function Navbar({ brand = 'BancaTCC', items = [], actions }: NavbarProps) {
  return (
    <nav className="navbar bg-body border-bottom" aria-label="Navegação superior">
      <div className="container-fluid justify-content-start column-gap-3 row-gap-2">
        <span className="navbar-brand mb-0">{brand}</span>
        {items.length > 0 && <MenuLinks items={items} className="navbar-nav flex-row flex-wrap gap-3" />}
        {actions != null && <div className="ms-auto">{actions}</div>}
      </div>
    </nav>
  )
}
