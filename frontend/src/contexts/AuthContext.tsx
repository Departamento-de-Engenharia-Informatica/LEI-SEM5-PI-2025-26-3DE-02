import React, { createContext, useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { User, AuthResponse } from "@/types/User"

type AuthContextType = {
  isAuthenticated: boolean
  user?: User | null
  isLoading: boolean
  loginWithGoogle: () => void
  handleGoogleCallback: (token: string, user: User) => void
  logout: () => void
}

const STORAGE_TOKEN_KEY = 'auth_token'
const STORAGE_USER_KEY = 'auth_user'

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const navigate = useNavigate()

  // Initialize from localStorage
  useEffect(() => {
    try {
      const token = localStorage.getItem(STORAGE_TOKEN_KEY)
      const userJson = localStorage.getItem(STORAGE_USER_KEY)
      if (token && userJson) {
        const userData = JSON.parse(userJson)
        setUser(userData)
        setIsAuthenticated(true)
      }
    } catch (err) {
      console.error('Error loading auth data:', err)
      localStorage.removeItem(STORAGE_TOKEN_KEY)
      localStorage.removeItem(STORAGE_USER_KEY)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const loginWithGoogle = () => {
    // Redirect to backend Google OAuth endpoint
    const backendUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'
    window.location.href = `${backendUrl}/api/auth/login/google`
  }

  const handleGoogleCallback = (token: string, user: User) => {
    try {
      console.log('AuthContext: Saving auth data...', { user })
      localStorage.setItem(STORAGE_TOKEN_KEY, token)
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user))
      setUser(user)
      setIsAuthenticated(true)
      console.log('AuthContext: Auth state updated, navigating to /')
      navigate('/', { replace: true })
    } catch (err) {
      console.error('AuthContext: Error saving auth data:', err)
    }
  }

  const logout = () => {
    try {
      localStorage.removeItem(STORAGE_TOKEN_KEY)
      localStorage.removeItem(STORAGE_USER_KEY)
    } catch (err) {
      console.error('Error clearing auth data:', err)
    }
    setUser(null)
    setIsAuthenticated(false)
    navigate('/login')
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, isLoading, loginWithGoogle, handleGoogleCallback, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
