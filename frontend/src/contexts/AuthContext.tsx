/**
 * AuthContext - Provides authentication state to the application
 * This is a thin wrapper around the useAuth hook to provide context to React components
 */
import React, { createContext, useContext } from 'react'
import { useAuth as useAuthHook } from '@/presentation/hooks/auth/useAuth'
import { User, AuthResponse } from '@/domain/auth/entities/User'

type AuthContextType = {
  isAuthenticated: boolean
  user?: User | null
  isLoading: boolean
  loginWithGoogle: () => void
  handleGoogleCallback: (authResponse: AuthResponse) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const auth = useAuthHook()

  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
