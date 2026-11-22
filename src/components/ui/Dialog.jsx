import { useId, useLayoutEffect, useRef } from 'react'
import Icon from './Icon'

export default function Dialog({ title, size, onClose, children }) {
  const ref = useRef(null)
  const titleId = useId()

  // layout effect: al desmontar, close() debe correr con el nodo aún en el DOM para devolver el foco
  useLayoutEffect(() => {
    const el = ref.current
    el.showModal()
    el.querySelector('[data-autofocus]')?.focus()
    return () => el.close()
  }, [])

  // Los eventos de un diálogo anidado burbujean en React: solo atendemos los propios
  function handleCancel(e) {
    if (e.target !== e.currentTarget) return
    e.preventDefault()
    onClose()
  }

  // El navegador puede cerrar con un segundo Esc sin pasar por cancel
  function handleClose(e) {
    if (e.target !== e.currentTarget || e.currentTarget.open || !e.currentTarget.isConnected) return
    e.currentTarget.showModal()
    onClose()
  }

  return (
    <dialog
      ref={ref}
      className={`ui-dialog${size ? ` ui-dialog--${size}` : ''}`}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClose={handleClose}
      onPointerDown={e => {
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        onClose()
      }}
    >
      <div className="ui-dialog-head">
        <h2 id={titleId} className="ui-dialog-title">{title}</h2>
        <button type="button" className="ui-icon-btn" onClick={onClose} aria-label="Cerrar">
          <Icon name="close" />
        </button>
      </div>
      <div className="ui-dialog-body">{children}</div>
    </dialog>
  )
}
