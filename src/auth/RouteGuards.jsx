import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'

// Pages that need a signed-in user. Remembers where the user was heading so sign-in can return there.
export function ProtectedRoute() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

// Sign-in and registration: signed-in users are sent on to where they were going (or the dashboard).
export function PublicOnlyRoute() {
  const { isAuthenticated } = useAuth()
  const { state } = useLocation()
  if (isAuthenticated) return <Navigate to={state?.from?.pathname ? state.from : '/'} replace />
  return <Outlet />
}
