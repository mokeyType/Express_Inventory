import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'https://express-inventory.onrender.com',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

let unauthorizedHandler = null

/**
 * Registers a single handler invoked strictly on confirmed 401 responses from
 * protected endpoints (never on login/register/me checks or 403 authorization errors).
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null
    }
  }
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const requestUrl = String(error?.config?.url || '')
    const isAuthEndpoint =
      requestUrl.startsWith('/auth/login') ||
      requestUrl.startsWith('/auth/register') ||
      requestUrl.startsWith('/auth/me') ||
      requestUrl.startsWith('/auth/logout')

    if (status === 401 && !isAuthEndpoint && unauthorizedHandler) {
      unauthorizedHandler()
    }

    return Promise.reject(error)
  },
)

export default api
