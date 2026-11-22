import { useCallback, useEffect, useMemo, useState } from 'react'
import { SESSION_EXPIRED } from '../api/client'
import { AuthContext } from './AuthContext'

const KEY = 'admin_token'

export default function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(KEY))
  const [expired, setExpired] = useState(false)

  const login = useCallback((newToken) => {
    localStorage.setItem(KEY, newToken)
    setToken(newToken)
    setExpired(false)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(KEY)
    setToken(null)
    setExpired(false)
  }, [])

  useEffect(() => {
    function handleExpired(e) {
      // Una respuesta tardía de un token viejo no debe cerrar una sesión nueva
      if (e.detail !== localStorage.getItem(KEY)) return
      localStorage.removeItem(KEY)
      setToken(null)
      setExpired(true)
    }
    window.addEventListener(SESSION_EXPIRED, handleExpired)
    return () => window.removeEventListener(SESSION_EXPIRED, handleExpired)
  }, [])

  const value = useMemo(() => ({ token, expired, login, logout }), [token, expired, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
