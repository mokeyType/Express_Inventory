import { useCallback, useEffect, useMemo, useState } from 'react'
import ThemeContext from './ThemeContextInstance'

const THEME_STORAGE_KEY = 'ei-theme'
const VALID_THEMES = new Set(['light', 'dark', 'system'])

function getStoredTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    return VALID_THEMES.has(saved) ? saved : 'light'
  } catch {
    return 'light'
  }
}

function getSystemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return 'light'
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getStoredTheme)
  const [systemTheme, setSystemTheme] = useState(getSystemTheme)

  const resolvedTheme = theme === 'system' ? systemTheme : theme

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const handleChange = (event) => {
      setSystemTheme(event.matches ? 'dark' : 'light')
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', resolvedTheme === 'dark')
    root.dataset.theme = resolvedTheme
  }, [resolvedTheme])

  const setTheme = useCallback((nextTheme) => {
    const safeTheme = VALID_THEMES.has(nextTheme) ? nextTheme : 'light'
    setThemeState(safeTheme)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, safeTheme)
    } catch {
      // Ignore storage errors (private mode / blocked storage)
    }
  }, [])

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
    }),
    [theme, resolvedTheme, setTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
