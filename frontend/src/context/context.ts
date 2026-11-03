import { createContext } from 'react'

export interface SettingsContextType {
  darkMode: boolean
  setDarkMode: (value: boolean) => void
  toggleDarkMode: () => void
  sortByCategory: boolean
  setSortByCategory: (value: boolean) => void
  toggleSortByCategory: () => void
  disabledCategories: string[]
  toggleCategory: (category: string) => void
  setAllCategoriesEnabled: (categories: string[], enableAll: boolean) => void
  isCategoryActive: (category: string) => boolean
}

export const SettingsContext = createContext<SettingsContextType | null>(null)
