import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Attach token from localStorage/sessionStorage (mock auth)
api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
    if (token) {
      // Axios v1 uses AxiosHeaders, but setting via headers['Authorization'] works
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      config.headers = {
        ...(config.headers ?? {}),
        Authorization: `Bearer ${token}`
      }
    }
  } catch (err) {
    // ignore
  }
  return config
})

export default api
