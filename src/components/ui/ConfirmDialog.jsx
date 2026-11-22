import Dialog from './Dialog'

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
}) {
  return (
    <Dialog title={title} onClose={onCancel}>
      <p className="ui-dialog-text">{message}</p>
      <div className="ui-dialog-actions">
        <button type="button" className="ui-btn ui-btn--secondary" onClick={onCancel} data-autofocus>{cancelLabel}</button>
        <button type="button" className="ui-btn ui-btn--danger" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </Dialog>
  )
}
