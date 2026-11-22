import Icon from './Icon'

export function Skeleton({ height = 16, width = '100%' }) {
  return <span className="ui-skeleton" style={{ height, width }} aria-hidden="true" />
}

export function LoadingPage({ label = 'Cargando…' }) {
  return (
    <div className="ui-page" role="status">
      <span className="ui-sr">{label}</span>
      <Skeleton height={34} width={260} />
      <Skeleton height={110} />
      <Skeleton height={380} />
    </div>
  )
}

export function EmptyState({ icon = 'search', title, children, action }) {
  return (
    <div className="ui-empty">
      <span className="ui-empty-icon"><Icon name={icon} size={22} /></span>
      <strong>{title}</strong>
      {children && <span>{children}</span>}
      {action}
    </div>
  )
}

export function ErrorState({ title = 'No se pudo cargar', error, onRetry }) {
  return (
    <div className="ui-card" role="alert">
      <EmptyState
        icon="alert"
        title={title}
        action={onRetry && (
          <button type="button" className="ui-btn ui-btn--secondary" onClick={onRetry}>
            <Icon name="refresh" size={15} />
            Reintentar
          </button>
        )}
      >
        {error?.message}
      </EmptyState>
    </div>
  )
}
