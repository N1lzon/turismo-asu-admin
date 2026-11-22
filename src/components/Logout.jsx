import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Cerrar sesión es una navegación para que pase por el aviso de cambios sin guardar
export default function Logout() {
  const { token, logout } = useAuth()
  useEffect(() => { logout() }, [logout])
  return token ? null : <Navigate to="/login" replace />
}
