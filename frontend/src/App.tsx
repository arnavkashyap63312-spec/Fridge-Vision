import { useState } from 'react'
import InventoryPage from './pages/InventoryPage'
import AddItemPage from './pages/AddItemPage'
import ScanPage from './pages/ScanPage'
import RecipesPage from './pages/RecipesPage'
import SettingsPage from './pages/SettingsPage'
import { SettingsProvider } from './context/SettingsProvider'

type Tab = 'inventory' | 'add' | 'scan' | 'recipes' | 'settings'

function MainContent() {
  const [tab, setTab] = useState<Tab>('inventory')

  const tabClass = (t: Tab) =>
    `rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
      tab === t
        ? 'bg-emerald-600 text-white'
        : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
    }`

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 transition-colors duration-200 dark:bg-gray-950 dark:text-gray-100">
      <header className="border-b border-gray-200 bg-white transition-colors dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <h1 className="text-lg font-bold text-gray-900 dark:text-white">🧊 Fridge Vision</h1>
          <nav className="flex gap-1 sm:gap-1.5">
            <button className={tabClass('inventory')} onClick={() => setTab('inventory')}>
              Inventory
            </button>
            <button className={tabClass('add')} onClick={() => setTab('add')}>
              Add Item
            </button>
            <button className={tabClass('scan')} onClick={() => setTab('scan')}>
              Scan
            </button>
            <button className={tabClass('recipes')} onClick={() => setTab('recipes')}>
              Recipes
            </button>
            <button className={tabClass('settings')} onClick={() => setTab('settings')}>
              Settings
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-6">
        {tab === 'inventory' ? (
          <InventoryPage onNavigateToAdd={() => setTab('add')} />
        ) : tab === 'add' ? (
          <AddItemPage onViewInventory={() => setTab('inventory')} />
        ) : tab === 'scan' ? (
          <ScanPage onViewInventory={() => setTab('inventory')} />
        ) : tab === 'recipes' ? (
          <RecipesPage />
        ) : (
          <SettingsPage />
        )}
      </main>
    </div>
  )
}

export default function App() {
  return (
    <SettingsProvider>
      <MainContent />
    </SettingsProvider>
  )
}
