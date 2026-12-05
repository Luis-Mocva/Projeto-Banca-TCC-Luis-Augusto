import type { ReactNode } from 'react'
import MenuLinks from './MenuLinks'
import type { MenuItem } from './MenuLinks'

interface SidebarProps {
  items: readonly MenuItem[]
  heading?: ReactNode
}

export default function Sidebar({ items, heading }: SidebarProps) {
  return (
    <nav className="bg-dark text-white p-3 h-100" data-bs-theme="dark" aria-label="Menu da área">
      {heading != null && <div className="fw-semibold mb-3">{heading}</div>}
      <MenuLinks items={items} className="nav nav-pills flex-column gap-1" />
    </nav>
  )
}
