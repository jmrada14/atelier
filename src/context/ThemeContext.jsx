import { createContext, useContext, useState, useEffect, useMemo } from 'react'

const ThemeContext = createContext(null)
const STORAGE_KEY = 'atelier_theme'

function getSystemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
    } catch {
      // Ignore storage errors
    }
    return 'light'
  })

  const [systemTheme, setSystemTheme] = useState(getSystemTheme)

  useEffect(() => {
    if (!window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e) => setSystemTheme(e.matches ? 'dark' : 'light')
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  const resolvedTheme = preference === 'system' ? systemTheme : preference

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute('content', resolvedTheme === 'dark' ? '#131416' : '#F7F6F3')
    }
    try {
      localStorage.setItem(STORAGE_KEY, preference)
    } catch {
      // Ignore storage errors
    }
  }, [preference, resolvedTheme])

  const toggleTheme = () => {
    setPreference((prev) => {
      const current = prev === 'system' ? systemTheme : prev
      return current === 'dark' ? 'light' : 'dark'
    })
  }

  const value = useMemo(
    () => ({ theme: preference, resolvedTheme, setTheme: setPreference, toggleTheme }),
    [preference, resolvedTheme]
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider')
  return ctx
}
