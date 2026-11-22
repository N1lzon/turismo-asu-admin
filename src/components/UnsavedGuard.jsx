import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'
import ConfirmDialog from './ui/ConfirmDialog'

/** `bypass` es un ref que se activa antes de navegar a propósito (p. ej. tras eliminar). */
export default function UnsavedGuard({ when, bypass }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    when && !bypass?.current && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!when) return
    function warn(e) {
      if (bypass?.current) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [when, bypass])

  if (blocker.state !== 'blocked') return null
  return (
    <ConfirmDialog
      title="Cambios sin guardar"
      message="Si salís ahora, se pierden los cambios que hiciste."
      confirmLabel="Salir sin guardar"
      cancelLabel="Seguir editando"
      onConfirm={() => blocker.proceed()}
      onCancel={() => blocker.reset()}
    />
  )
}
