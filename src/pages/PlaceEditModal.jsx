import { useCallback, useRef } from 'react'
import { useFeedback } from '../context/FeedbackContext'
import PlaceEditForm from './PlaceEditForm'
import Dialog from '../components/ui/Dialog'
import './PlaceEditModal.css'

export default function PlaceEditModal({ id, onClose, onDeleted, onSaved }) {
  const { confirm } = useFeedback()
  const dirty = useRef(false)
  const trackDirty = useCallback(value => { dirty.current = value }, [])

  async function handleClose() {
    if (dirty.current) {
      const discard = await confirm({
        title: 'Cambios sin guardar',
        message: 'Si cerrás ahora, se pierden los cambios que hiciste.',
        confirmLabel: 'Cerrar sin guardar',
        cancelLabel: 'Seguir editando',
      })
      if (!discard) return
    }
    onClose()
  }

  return (
    <Dialog title="Editar lugar" size="lg" onClose={handleClose}>
      <div className="pem-content">
        <PlaceEditForm
          id={id}
          renderHeader={(place, actions) => (
            <div className="pem-header">
              <h3 className="pem-name">{place.name}</h3>
              <div className="ui-header-actions">{actions}</div>
            </div>
          )}
          onSaved={onSaved}
          onDirtyChange={trackDirty}
          onDeleted={() => { onDeleted?.(); onClose() }}
        />
      </div>
    </Dialog>
  )
}
