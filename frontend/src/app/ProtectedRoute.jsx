import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'

export default function ProtectedRoute() {
  const { isAuthenticated, user } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (user?.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />
  }

  return <Outlet />
}

export function StoreRoute() {
  const { user } = useAuth()
  if (user?.role === 'superadmin') {
    return <Navigate to="/superadmin" replace />
  }
  return <Outlet />
}

export function OwnerRoute() {
  const { user } = useAuth()
  if (user?.role !== 'owner' && user?.role !== 'admin') {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}

export function SuperAdminRoute() {
  const { user } = useAuth()
  if (user?.role !== 'superadmin') {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}
