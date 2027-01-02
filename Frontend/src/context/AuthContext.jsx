import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import api, { setUnauthorizedHandler } from '../services/api'
import AuthContext from './AuthContextInstance'

function consumeOAuthFreshLoginParam() {
  if (typeof window === 'undefined') return false
  try {
    const url = new URL(window.location.href)
    if (url.searchParams.get('login') === '1') {
      url.searchParams.delete('login')
      const cleaned = `${url.pathname}${url.search}${url.hash}`
      window.history.replaceState(window.history.state, '', cleaned || '/')
      return true
    }
  } catch {
    // Ignore malformed URLs
  }
  return false
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  // Strictly in-memory flag distinguishing a fresh login from session restoration/refresh/new tab.
  const [freshLogin, setFreshLogin] = useState(false)
  const handlingExpiryRef = useRef(false)
  const userRef = useRef(null)

  useEffect(() => {
    userRef.current = user
  }, [user])

  const checkAuth = useCallback(async () => {
    setLoading(true)

    try {
      const response = await api.get('/auth/me')
      setUser(response.data)
      handlingExpiryRef.current = false
      return response.data
    } catch {
      setUser(null)
      setFreshLogin(false)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const login = async (credentials) => {
    const response = await api.post('/auth/login', {
      email: credentials.email,
      password: credentials.password,
    })

    handlingExpiryRef.current = false
    setUser(response.data)
    setFreshLogin(true)
    return response.data
  }

  const register = async (accountData) => {
    const response = await api.post('/auth/register', {
      name: accountData.name,
      email: accountData.email,
      password: accountData.password,
      verificationToken: accountData.verificationToken,
    })

    handlingExpiryRef.current = false
    setUser(response.data)
    setFreshLogin(true)
    return response.data
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      handlingExpiryRef.current = false
      setFreshLogin(false)
      setUser(null)
    }
  }

  const consumeFreshLogin = useCallback(() => {
    setFreshLogin(false)
  }, [])

  const updateUserDemoPreference = useCallback((showDemoOnLogin) => {
    setUser((prev) => (prev ? { ...prev, showDemoOnLogin: Boolean(showDemoOnLogin) } : prev))
  }, [])

  // Handle confirmed session expiry from protected API calls once (no toast storms or loops)
  useEffect(() => {
    return setUnauthorizedHandler(() => {
      if (!userRef.current || handlingExpiryRef.current) return
      handlingExpiryRef.current = true
      setFreshLogin(false)
      setUser(null)
      toast.error('Your session has expired. Please sign in again to continue.')
    })
  }, [])

  useEffect(() => {
    let isMounted = true
    const cameFromOAuth = consumeOAuthFreshLoginParam()

    async function verifySession() {
      try {
        const response = await api.get('/auth/me')
        if (isMounted) {
          setUser(response.data)
          if (cameFromOAuth) {
            setFreshLogin(true)
          }
        }
      } catch {
        if (isMounted) {
          setUser(null)
          setFreshLogin(false)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    verifySession()

    return () => {
      isMounted = false
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      loading,
      freshLogin,
      consumeFreshLogin,
      updateUserDemoPreference,
      login,
      register,
      logout,
      checkAuth,
    }),
    [checkAuth, consumeFreshLogin, freshLogin, loading, updateUserDemoPreference, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
