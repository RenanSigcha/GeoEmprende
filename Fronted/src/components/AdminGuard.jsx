import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Cargando } from './ui'

export default function AdminGuard({ children }) {
  const { user, loading } = useAuth()

  if (loading) return <Cargando texto="Verificando sesión…" />
  if (!user)   return <Navigate to="/admin/login" replace />

  return children
}
