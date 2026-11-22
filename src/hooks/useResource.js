import { useCallback, useEffect, useState } from 'react'

/** Carga datos con `loader` (memorizado con useCallback) y descarta respuestas viejas. */
export default function useResource(loader) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState({})

  useEffect(() => {
    let active = true
    loader().then(
      data => { if (active) setState({ loader, attempt, data }) },
      error => { if (active) setState({ loader, attempt, error }) },
    )
    return () => { active = false }
  }, [loader, attempt])

  const reload = useCallback(() => setAttempt(n => n + 1), [])
  const loading = state.loader !== loader || state.attempt !== attempt

  return {
    data: state.loader === loader ? state.data : undefined,
    error: loading ? undefined : state.error,
    loading,
    reload,
  }
}
