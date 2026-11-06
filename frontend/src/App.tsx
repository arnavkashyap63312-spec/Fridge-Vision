import { useState } from 'react'
import InventoryPage from './pages/InventoryPage'
import AddItemPage from './pages/AddItemPage'
import ScanPage from './pages/ScanPage'
import RecipesPage from './pages/RecipesPage'
import SettingsPage from './pages/SettingsPage'
import Mascot from './components/Mascot'
import { SettingsProvider } from './context/SettingsProvider'

type Tab = 'inventory' | 'add' | 'scan' | 'recipes' | 'settings'

const TAB_CONFIG: Record<Tab, { label: string; icon: string }> = {
  inventory: { label: 'Inventory', icon: '🧊' },
  add:       { label: 'Add Item', icon: '➕' },
  scan:      { label: 'Scan', icon: '📷' },
  recipes:   { label: 'Recipes', icon: '🍳' },
  settings:  { label: 'Settings', icon: '⚙️' },
}

function MainContent() {
  const [tab, setTab] = useState<Tab>('inventory')

  return (
    <div className="min-h-screen bg-[#f8f7f4] text-gray-900 transition-colors duration-300 dark:bg-[#0f1319] dark:text-gray-100">
      {/* ── Header with Duolingo-style Mascot & 3D Tabs ────────────── */}
      <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-white/95 backdrop-blur-md transition-all dark:border-white/6 dark:bg-[#161b27]/95">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-2.5">
          {/* Logo with interactive animated mascot */}
          <div className="flex items-center gap-2.5 group cursor-pointer" onClick={() => setTab('inventory')}>
            <Mascot size="sm" mood={tab === 'recipes' ? 'excited' : 'happy'} speech="Stay frosty!" />
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-gray-900 dark:text-white flex items-center gap-1.5">
                Fridge Vision
                <span className="hidden sm:inline-block rounded-md bg-emerald-100 px-1.5 py-0.2 text-[10px] font-extrabold uppercase text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                  Pro
                </span>
              </h1>
            </div>
          </div>

          {/* Duolingo 3D Tactile Nav Tabs */}
          <nav className="flex items-center gap-1 sm:gap-1.5" aria-label="Main navigation">
            {(Object.keys(TAB_CONFIG) as Tab[]).map((t) => {
              const active = tab === t
              return (
                <button
                  key={t}
                  className={`duo-tab px-2.5 py-1.5 text-xs sm:text-sm font-bold flex items-center gap-1 ${
                    active ? 'duo-tab-active' : 'duo-tab-inactive'
                  }`}
                  onClick={() => setTab(t)}
                  aria-current={active ? 'page' : undefined}
                >
                  <span className={`transition-transform duration-200 ${active ? 'scale-110' : 'group-hover:scale-105'}`}>
                    {TAB_CONFIG[t].icon}
                  </span>
                  <span className="hidden sm:inline">{TAB_CONFIG[t].label}</span>
                </button>
              )
            })}
          </nav>
        </div>
      </header>

      {/* ── Main content with Snappy Duolingo-style Page Transitions ── */}
      <main key={tab} className="animate-duo-slide-up mx-auto max-w-2xl px-4 py-6">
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
