import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('phoneshop.token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = String(error.config?.url || '')
    const isAuthRequest = url.includes('/auth/login')
    const disabled = error.response?.data?.code === 'ACCOUNT_DISABLED'
    if ((status === 401 || disabled) && !isAuthRequest) {
      localStorage.removeItem('phoneshop.session')
      localStorage.removeItem('phoneshop.token')
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login')
      }
    }
    return Promise.reject(error)
  },
)
