import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth} from '@/contexts/AuthContext'
import { Role } from '@/domain/auth/entities/User'
import { LoadingSpinner } from './ui/loading-spinner'

type ProtectedRouteProps = {
  children: JSX.Element
  allowedRoles?: Role[]
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, user, isLoading } = useAuth()

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const role = user?.role
    if (!role || !allowedRoles.includes(role)) {
      return <Navigate to="/forbidden" replace />
    }
  }

  return children
}

export default ProtectedRoute
