import type { ReactNode } from 'react'

export interface TableColumn<T> {
  key: string
  header: ReactNode
  render: (row: T) => ReactNode
}

interface TableProps<T extends { id: number }> {
  columns: readonly TableColumn<T>[]
  data: readonly T[]
  renderActions?: (row: T) => ReactNode
  caption?: string
  emptyMessage?: string
}

export default function Table<T extends { id: number }>({
  columns, data, renderActions, caption, emptyMessage = 'Nenhum registro encontrado.',
}: TableProps<T>) {
  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0">
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((column) => <th key={column.key} scope="col">{column.header}</th>)}
            {renderActions && <th scope="col">Ações</th>}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 && (
            <tr>
              <td colSpan={columns.length + Number(Boolean(renderActions))} className="text-center text-body-secondary">
                {emptyMessage}
              </td>
            </tr>
          )}
          {data.map((row) => (
            <tr key={row.id}>
              {columns.map((column) => <td key={column.key}>{column.render(row)}</td>)}
              {renderActions && <td>{renderActions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
