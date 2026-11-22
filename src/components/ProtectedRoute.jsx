import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { token } = useAuth()
  const { pathname, search } = useLocation()
  if (!token) return <Navigate to="/login" replace state={{ from: pathname + search }} />
  return children
}
