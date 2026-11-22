import Icon from '../ui/Icon'

export default function EditorNotices({ error, ignored, labels }) {
  return (
    <>
      {error && (
        <p className="ui-notice ui-notice--error editor-notice" role="alert">
          <Icon name="alert" />
          No se pudo guardar: {error}
        </p>
      )}
      {ignored.length > 0 && (
        <p className="ui-notice ui-notice--warn editor-notice" role="alert">
          <Icon name="alert" />
          <span>
            <strong>El servidor no guardó: {ignored.map(key => labels[key]).join(', ')}.</strong>{' '}
            El backend todavía no acepta ese cambio desde el panel.
          </span>
        </p>
      )}
    </>
  )
}
