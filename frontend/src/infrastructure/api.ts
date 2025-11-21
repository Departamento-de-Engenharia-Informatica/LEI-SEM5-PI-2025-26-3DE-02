import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'
import { AuthResponse, RefreshTokenRequest, TokenData } from '@/domain/auth/entities/User'
import { getApiBaseUrl } from '@/config/environment'

const API_BASE = getApiBaseUrl()

const STORAGE_TOKEN_KEY = 'auth_tokens'
const STORAGE_USER_KEY = 'auth_user'

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json'
  }
})

let isRefreshing = false
let failedQueue: Array<{
  resolve: (value?: unknown) => void
  reject: (reason?: unknown) => void
}> = []

const processQueue = (error: Error | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error)
    } else {
      prom.resolve()
    }
  })
  failedQueue = []
}

const getTokenData = (): TokenData | null => {
  try {
    const tokenStr = localStorage.getItem(STORAGE_TOKEN_KEY)
    if (!tokenStr) return null
    return JSON.parse(tokenStr) as TokenData
  } catch {
    return null
  }
}

const saveTokenData = (tokenData: TokenData) => {
  localStorage.setItem(STORAGE_TOKEN_KEY, JSON.stringify(tokenData))
}

const clearAuthData = () => {
  localStorage.removeItem(STORAGE_TOKEN_KEY)
  localStorage.removeItem(STORAGE_USER_KEY)
}

const isTokenExpired = (expiresAt: number): boolean => {
  // Add 30 second buffer before actual expiration
  return Date.now() >= expiresAt - 30000
}

// Request interceptor: Attach JWT token
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    // Skip auth for refresh endpoint, login endpoints, and activation endpoints
    if (config.url?.includes('/auth/refresh') || 
        config.url?.includes('/auth/login') ||
        config.url?.includes('/auth/callback') ||
        config.url?.includes('/auth/activation')) {
      return config
    }

    const tokenData = getTokenData()
    if (!tokenData) {
      return config
    }

    // Check if access token is expired or about to expire
    if (isTokenExpired(tokenData.accessTokenExpiresAt)) {
      // Check if refresh token is also expired
      if (isTokenExpired(tokenData.refreshTokenExpiresAt)) {
        // Both tokens expired, redirect to login
        clearAuthData()
        window.location.href = '/login'
        return Promise.reject(new Error('Session expired'))
      }

      // Try to refresh the token
      try {
        const newTokenData = await refreshAccessToken(tokenData.refreshToken)
        saveTokenData(newTokenData)
        config.headers.Authorization = `Bearer ${newTokenData.accessToken}`
      } catch (error) {
        // Refresh failed, redirect to login
        clearAuthData()
        window.location.href = '/login'
        return Promise.reject(error)
      }
    } else {
      // Token is still valid
      config.headers.Authorization = `Bearer ${tokenData.accessToken}`
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor: Handle 401 errors
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    // If error is 401 and we haven't retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (originalRequest.url?.includes('/auth/refresh')) {
        // Refresh token is invalid, clear auth and redirect
        clearAuthData()
        window.location.href = '/login'
        return Promise.reject(error)
      }

      if (isRefreshing) {
        // If already refreshing, queue this request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then(() => {
            const tokenData = getTokenData()
            if (tokenData) {
              originalRequest.headers.Authorization = `Bearer ${tokenData.accessToken}`
            }
            return api(originalRequest)
          })
          .catch((err) => Promise.reject(err))
      }

      originalRequest._retry = true
      isRefreshing = true

      const tokenData = getTokenData()
      if (!tokenData || isTokenExpired(tokenData.refreshTokenExpiresAt)) {
        isRefreshing = false
        clearAuthData()
        window.location.href = '/login'
        return Promise.reject(error)
      }

      try {
        const newTokenData = await refreshAccessToken(tokenData.refreshToken)
        saveTokenData(newTokenData)
        originalRequest.headers.Authorization = `Bearer ${newTokenData.accessToken}`
        processQueue()
        return api(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError as Error)
        clearAuthData()
        window.location.href = '/login'
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

const refreshAccessToken = async (refreshToken: string): Promise<TokenData> => {
  const response = await axios.post<AuthResponse>(
    `${API_BASE}/auth/refresh`,
    { refreshToken } as RefreshTokenRequest,
    {
      headers: { 'Content-Type': 'application/json' }
    }
  )

  const now = Date.now()
  return {
    accessToken: response.data.accessToken,
    refreshToken: response.data.refreshToken,
    accessTokenExpiresAt: now + response.data.accessTokenExpiresIn * 1000,
    refreshTokenExpiresAt: now + response.data.refreshTokenExpiresIn * 1000
  }
}

export { getTokenData, saveTokenData, clearAuthData }
export default api
