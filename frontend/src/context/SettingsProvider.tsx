import { useState, useEffect, useLayoutEffect, type ReactNode } from 'react'
import { SettingsContext, type AppIcon, type ThemeMode } from './context'

function readInitialTheme(): ThemeMode {
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('tourDemo')) return 'light'
  const saved = localStorage.getItem('fv_theme_mode')
  if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
  // Migrate legacy boolean setting; default to light for new users.
  if (localStorage.getItem('fv_dark_mode') === 'true') return 'dark'
  return 'light'
}

function resolveIsDark(mode: ThemeMode): boolean {
  if (mode === 'dark') return true
  if (mode === 'light') return false
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
}

function setAssetHref(id: string, href: string) {
  const el = document.getElementById(id)
  if (el && el.getAttribute('href') !== href) el.setAttribute('href', href)
}

function readInitialAppIcon(): AppIcon {
  try {
    return localStorage.getItem('fv_app_icon') === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme)
  const [appIcon, setAppIconState] = useState<AppIcon>(readInitialAppIcon)
  const [systemDark, setSystemDark] = useState<boolean>(() => resolveIsDark('system'))

  const [sortByCategory, setSortByCategoryState] = useState<boolean>(() => {
    const saved = localStorage.getItem('fv_sort_by_category')
    return saved === null ? true : saved === 'true'
  })

  const darkMode = theme === 'dark' || (theme === 'system' && systemDark)

  useEffect(() => {
    if (theme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    setSystemDark(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [theme])

  useLayoutEffect(() => {
    const bg = darkMode ? '#171B18' : '#F7F4ED'
    if (darkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    document.documentElement.style.backgroundColor = bg
    document.documentElement.style.colorScheme = darkMode ? 'dark' : 'light'
    document.body.style.backgroundColor = bg
    localStorage.setItem('fv_theme_mode', theme)
    localStorage.setItem('fv_dark_mode', String(darkMode))
    document.querySelectorAll('meta[name="theme-color"]').forEach((el) => {
      el.setAttribute('content', bg)
    })
  }, [theme, darkMode])

  useLayoutEffect(() => {
    const iconDark = appIcon === 'dark'
    try {
      localStorage.setItem('fv_app_icon', appIcon)
    } catch { /* The picker still works for this visit if storage is unavailable. */ }
    setAssetHref('fv-manifest', iconDark ? '/manifest-dark.webmanifest' : '/manifest.webmanifest')
    setAssetHref('fv-favicon', iconDark ? '/favicon-fv-dark.png' : '/favicon-fv.png')
    setAssetHref(
      'fv-apple-touch-icon',
      iconDark ? '/icons/fv-icon-180-dark.png' : '/icons/fv-icon-180.png'
    )
  }, [appIcon])

  const setAppIcon = (val: AppIcon) => setAppIconState(val)
  const setTheme = (val: ThemeMode) => setThemeState(val)
  const setDarkMode = (val: boolean) => setThemeState(val ? 'dark' : 'light')
  const toggleDarkMode = () => setThemeState((prev) => (resolveIsDark(prev) ? 'light' : 'dark'))

  const setSortByCategory = (val: boolean) => {
    setSortByCategoryState(val)
    localStorage.setItem('fv_sort_by_category', String(val))
  }

  const toggleSortByCategory = () => {
    setSortByCategoryState((prev) => {
      const next = !prev
      localStorage.setItem('fv_sort_by_category', String(next))
      return next
    })
  }

  const [disabledCategories, setDisabledCategories] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('fv_disabled_categories')
      return stored ? JSON.parse(stored) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem('fv_disabled_categories', JSON.stringify(disabledCategories))
  }, [disabledCategories])

  const toggleCategory = (category: string) => {
    setDisabledCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    )
  }

  const setAllCategoriesEnabled = (categories: string[], enableAll: boolean) => {
    if (enableAll) {
      setDisabledCategories((prev) => prev.filter((c) => !categories.includes(c)))
    } else {
      setDisabledCategories((prev) => Array.from(new Set([...prev, ...categories])))
    }
  }

  const isCategoryActive = (category: string) => {
    return !disabledCategories.includes(category)
  }

  return (
    <SettingsContext.Provider
      value={{
        theme,
        setTheme,
        darkMode,
        setDarkMode,
        toggleDarkMode,
        appIcon,
        setAppIcon,
        sortByCategory,
        setSortByCategory,
        toggleSortByCategory,
        disabledCategories,
        toggleCategory,
        setAllCategoriesEnabled,
        isCategoryActive,
      }}
    >
      {children}
    </SettingsContext.Provider>
  )
}
