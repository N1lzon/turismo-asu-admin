import { formatNumber } from '../../lib/format'
import Icon from './Icon'

export default function Pagination({ page, pageSize, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages === 1) return null

  return (
    <nav className="ui-pager" aria-label="Paginación">
      <span>
        {formatNumber((page - 1) * pageSize + 1)}–{formatNumber(Math.min(page * pageSize, total))} de {formatNumber(total)}
      </span>
      <div className="ui-pager-controls">
        <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" disabled={page === 1} onClick={() => onChange(page - 1)}>
          <Icon name="left" size={14} />
          Anterior
        </button>
        <span>Página {page} de {pages}</span>
        <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" disabled={page === pages} onClick={() => onChange(page + 1)}>
          Siguiente
          <Icon name="right" size={14} />
        </button>
      </div>
    </nav>
  )
}
