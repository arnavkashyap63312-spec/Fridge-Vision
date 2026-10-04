import { createContext } from 'react'

export interface SettingsContextType {
  darkMode: boolean
  setDarkMode: (value: boolean) => void
  toggleDarkMode: () => void
  sortByCategory: boolean
  setSortByCategory: (value: boolean) => void
  toggleSortByCategory: () => void
}

export const SettingsContext = createContext<SettingsContextType | null>(null)
