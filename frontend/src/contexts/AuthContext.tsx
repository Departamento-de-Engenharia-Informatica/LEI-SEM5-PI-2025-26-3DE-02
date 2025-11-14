import React, { createContext, useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { User, AuthResponse } from "@/types/User"
import { saveTokenData, clearAuthData, getTokenData } from "@/infrastructure/api";
import api from "@/infrastructure/api";

type AuthContextType = {
  isAuthenticated: boolean
  user?: User | null
  isLoading: boolean
  loginWithGoogle: () => void
  handleGoogleCallback: (authResponse: AuthResponse) => void
  logout: () => void
}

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
      const tokenData = getTokenData()
      const userJson = localStorage.getItem(STORAGE_USER_KEY)
      
      if (tokenData && userJson) {
        const userData = JSON.parse(userJson)
        
        // Check if refresh token is still valid
        if (Date.now() < tokenData.refreshTokenExpiresAt) {
          setUser(userData)
          setIsAuthenticated(true)
        } else {
          // Refresh token expired, clear everything
          clearAuthData()
        }
      }
    } catch (err) {
      console.error('Error loading auth data:', err)
      clearAuthData()
    } finally {
      setIsLoading(false)
    }
  }, [])

  const loginWithGoogle = () => {
    // Redirect to backend Google OAuth endpoint
    const backendUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'
    window.location.href = `${backendUrl}/api/auth/login/google`
  }

  const handleGoogleCallback = (authResponse: AuthResponse) => {
    try {
      console.log('AuthContext: Saving auth data...', { user: authResponse.user })
      
      // Calculate expiration timestamps
      const now = Date.now()
      const tokenData = {
        accessToken: authResponse.accessToken,
        refreshToken: authResponse.refreshToken,
        accessTokenExpiresAt: now + authResponse.accessTokenExpiresIn * 1000,
        refreshTokenExpiresAt: now + authResponse.refreshTokenExpiresIn * 1000
      }
      
      saveTokenData(tokenData)
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(authResponse.user))
      
      setUser(authResponse.user)
      setIsAuthenticated(true)
      
      console.log('AuthContext: Auth state updated, navigating to /')
      navigate('/', { replace: true })
    } catch (err) {
      console.error('AuthContext: Error saving auth data:', err)
    }
  }

  const logout = async () => {
    try {
      const tokenData = getTokenData()
      if (tokenData) {
        // Call logout endpoint to revoke refresh token
        await api.post('/auth/logout', {
          refreshToken: tokenData.refreshToken
        }).catch(() => {
          // Ignore errors, we're logging out anyway
        })
      }
    } catch (err) {
      console.error('Error during logout:', err)
    } finally {
      clearAuthData()
      setUser(null)
      setIsAuthenticated(false)
      navigate('/login')
    }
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
