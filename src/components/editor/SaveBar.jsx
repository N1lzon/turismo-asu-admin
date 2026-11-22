export default function SaveBar({ dirty, saving, onDiscard }) {
  return (
    <div className={`editor-savebar${dirty ? ' editor-savebar--dirty' : ''}`}>
      <span className="editor-savebar-status" role="status">
        <span className="ui-dot" />
        {saving ? 'Guardando…' : dirty ? 'Cambios sin guardar' : 'Sin cambios'}
      </span>
      {dirty && (
        <button type="button" className="ui-btn ui-btn--ghost" onClick={onDiscard} disabled={saving}>Descartar</button>
      )}
      <button type="submit" className="ui-btn ui-btn--primary" disabled={!dirty || saving}>
        {saving ? 'Guardando…' : 'Guardar'}
      </button>
    </div>
  )
}
