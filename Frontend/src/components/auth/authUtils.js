import { getNormalizedErrorMessage } from '@/lib/errors'

const ALLOWED_REDIRECT_PREFIXES = ['/dashboard', '/products', '/sales', '/settings', '/about']

/**
 * Validates internal return-to destinations to prevent open redirects and loops.
 */
export function getSafeRedirectPath(rawPath, fallback = '/dashboard') {
  if (typeof rawPath !== 'string' || !rawPath.startsWith('/') || rawPath.startsWith('//')) {
    return fallback
  }

  const normalized = rawPath.split('?')[0].split('#')[0]
  if (normalized === '/login' || normalized === '/register' || normalized === '/') {
    return fallback
  }

  const isAllowed = ALLOWED_REDIRECT_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  )
  return isAllowed ? rawPath : fallback
}

/**
 * Returns the backend-managed Google OAuth2 authorization endpoint URL.
 */
export function getGoogleAuthUrl() {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'https://express-inventory.onrender.com'
  return `${baseUrl}/auth/google`
}

/**
 * Maps Axios authentication failures to safe, user-facing messages
 * while preserving 401 credential ambiguity and 403 provider-mismatch messages.
 */
export function getAuthErrorMessage(error, fallbackMessage) {
  const status = error?.response?.status
  if (status === 401) {
    return 'Invalid email or password. Please check your details and try again.'
  }
  return getNormalizedErrorMessage(error, fallbackMessage)
}
