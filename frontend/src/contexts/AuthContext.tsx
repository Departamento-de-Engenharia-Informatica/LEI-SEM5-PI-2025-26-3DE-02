import React, { createContext, useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

type User = {
  username: string
}

type AuthContextType = {
  isAuthenticated: boolean
  user?: User | null
  login: (username: string, password: string, remember?: boolean) => Promise<void>
  logout: () => void
}

const STORAGE_TOKEN_KEY = 'auth_token'
const STORAGE_USER_KEY = 'auth_user'

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const navigate = useNavigate()

  // initialize from localStorage
  useEffect(() => {
    try {
      const token = localStorage.getItem(STORAGE_TOKEN_KEY)
      const userJson = localStorage.getItem(STORAGE_USER_KEY)
      if (token) {
        setIsAuthenticated(true)
        if (userJson) setUser(JSON.parse(userJson))
      }
    } catch (err) {
      // ignore
    }
  }, [])

  const login = async (username: string, _password: string, remember = true) => {
    // Mock login: generate a fake token and persist user
    // In future replace with real API call via src/services/api.ts
    const fakeToken = `dev-token:${username}:${Date.now()}`
    try {
      if (remember) {
        localStorage.setItem(STORAGE_TOKEN_KEY, fakeToken)
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify({ username }))
      } else {
        // session-only: store in memory only
        sessionStorage.setItem(STORAGE_TOKEN_KEY, fakeToken)
        sessionStorage.setItem(STORAGE_USER_KEY, JSON.stringify({ username }))
      }
      setUser({ username })
      setIsAuthenticated(true)
      navigate('/')
    } catch (err) {
      // fallback
      setUser({ username })
      setIsAuthenticated(true)
      navigate('/')
    }
  }

  const logout = () => {
    try {
      localStorage.removeItem(STORAGE_TOKEN_KEY)
      localStorage.removeItem(STORAGE_USER_KEY)
      sessionStorage.removeItem(STORAGE_TOKEN_KEY)
      sessionStorage.removeItem(STORAGE_USER_KEY)
    } catch (err) {
      // ignore
    }
    setUser(null)
    setIsAuthenticated(false)
    navigate('/login')
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
