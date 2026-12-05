import { NavLink } from 'react-router-dom'

export interface MenuItem {
  to: string
  label: string
  end?: boolean
}

interface MenuLinksProps {
  items: readonly MenuItem[]
  className: string
}

export default function MenuLinks({ items, className }: MenuLinksProps) {
  return (
    <ul className={className}>
      {items.map(({ to, label, end }) => (
        <li className="nav-item" key={to}>
          <NavLink className="nav-link" to={to} end={end}>{label}</NavLink>
        </li>
      ))}
    </ul>
  )
}
