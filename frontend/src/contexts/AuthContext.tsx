import React, { createContext, useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

export type Role = 'admin' | 'operator' | 'viewer'

type User = {
  username: string
  role: Role
}

type AuthContextType = {
  isAuthenticated: boolean
  user?: User | null
  login: (username: string, password: string, role?: Role, remember?: boolean) => Promise<void>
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
      const userJson = localStorage.getItem(STORAGE_USER_KEY) || sessionStorage.getItem(STORAGE_USER_KEY)
      if (token || userJson) {
        setIsAuthenticated(true)
        if (userJson) {
          try {
            setUser(JSON.parse(userJson))
          } catch (e) {
            // ignore
          }
        }
      }
    } catch (err) {
      // ignore
    }
  }, [])

  const login = async (username: string, _password: string, role: Role = 'viewer', remember = true) => {
    // Mock login: generate a fake token and persist user with a role
    const fakeToken = `dev-token:${username}:${Date.now()}`
    const userObj: User = { username, role }
    try {
      if (remember) {
        localStorage.setItem(STORAGE_TOKEN_KEY, fakeToken)
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(userObj))
      } else {
        sessionStorage.setItem(STORAGE_TOKEN_KEY, fakeToken)
        sessionStorage.setItem(STORAGE_USER_KEY, JSON.stringify(userObj))
      }
      setUser(userObj)
      setIsAuthenticated(true)
      navigate('/')
    } catch (err) {
      setUser(userObj)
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
