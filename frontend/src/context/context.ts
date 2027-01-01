import { createContext } from 'react'

export type ThemeMode = 'light' | 'dark' | 'system'
export type AppIcon = 'light' | 'dark'

export interface SettingsContextType {
  theme: ThemeMode
  setTheme: (value: ThemeMode) => void
  darkMode: boolean
  setDarkMode: (value: boolean) => void
  toggleDarkMode: () => void
  appIcon: AppIcon
  setAppIcon: (value: AppIcon) => void
  sortByCategory: boolean
  setSortByCategory: (value: boolean) => void
  toggleSortByCategory: () => void
  disabledCategories: string[]
  toggleCategory: (category: string) => void
  setAllCategoriesEnabled: (categories: string[], enableAll: boolean) => void
  isCategoryActive: (category: string) => boolean
}

export const SettingsContext = createContext<SettingsContextType | null>(null)
