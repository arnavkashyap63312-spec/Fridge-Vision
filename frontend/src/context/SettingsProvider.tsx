import { useState, useEffect, type ReactNode } from 'react'
import { SettingsContext } from './context'

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [darkMode, setDarkModeState] = useState<boolean>(() => {
    return localStorage.getItem('fv_dark_mode') === 'true'
  })

  const [sortByCategory, setSortByCategoryState] = useState<boolean>(() => {
    return localStorage.getItem('fv_sort_by_category') === 'true'
  })

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    localStorage.setItem('fv_dark_mode', String(darkMode))
  }, [darkMode])

  const setDarkMode = (val: boolean) => {
    setDarkModeState(val)
  }

  const toggleDarkMode = () => {
    setDarkModeState((prev) => !prev)
  }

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

  return (
    <SettingsContext.Provider
      value={{
        darkMode,
        setDarkMode,
        toggleDarkMode,
        sortByCategory,
        setSortByCategory,
        toggleSortByCategory,
      }}
    >
      {children}
    </SettingsContext.Provider>
  )
}
