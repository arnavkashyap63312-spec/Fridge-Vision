import { useState } from 'react'
import InventoryPage from './pages/InventoryPage'
import AddItemPage from './pages/AddItemPage'
import ScanPage from './pages/ScanPage'
import RecipesPage from './pages/RecipesPage'
import SettingsPage from './pages/SettingsPage'
import { SettingsProvider } from './context/SettingsProvider'
import { NavIcon, NavSparks, type NavIconType } from './components/NavIcons'

type Tab = NavIconType

const TAB_CONFIG: Record<Tab, { label: string }> = {
  inventory: { label: 'Inventory' },
  add:       { label: 'Add Item' },
  scan:      { label: 'Scan' },
  recipes:   { label: 'Recipes' },
  settings:  { label: 'Settings' },
}

function MainContent() {
  const [tab, setTab] = useState<Tab>('inventory')
  const [animatingTab, setAnimatingTab] = useState<Tab | null>(null)
  const [animKey, setAnimKey] = useState(0)

  const handleTabClick = (t: Tab) => {
    setTab(t)
    setAnimatingTab(t)
    setAnimKey((prev) => prev + 1)
  }

  return (
    <div className="min-h-screen bg-[#f8f7f4] text-gray-900 transition-colors duration-300 dark:bg-[#0f1319] dark:text-gray-100">
      {/* ── Header with 3D Tabs ────────────── */}
      <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-white/95 backdrop-blur-md transition-all dark:border-white/6 dark:bg-[#161b27]/95">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-2.5">
          {/* Static Brand / Title */}
          <div className="flex items-center gap-2.5 select-none py-1">
            <h1 className="text-base font-extrabold tracking-tight text-gray-900 dark:text-white">
              Fridge Vision
            </h1>
          </div>

          {/* Duolingo 3D Tactile Nav Tabs */}
          <nav className="flex items-center gap-1 sm:gap-1.5" aria-label="Main navigation">
            {(Object.keys(TAB_CONFIG) as Tab[]).map((t) => {
              const active = tab === t
              const isAnimating = animatingTab === t
              return (
                <button
                  key={t}
                  type="button"
                  className={`duo-tab px-2 sm:px-2.5 py-1.5 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 relative cursor-pointer ${
                    active ? 'duo-tab-active' : 'duo-tab-inactive'
                  }`}
                  onClick={() => handleTabClick(t)}
                  aria-current={active ? 'page' : undefined}
                >
                  {/* Duolingo-style celebration sparks on active tab */}
                  {active && <NavSparks key={`sparks-${t}-${animKey}`} />}

                  {/* 3D Dimensional Nav Icon with Antigravity click animation */}
                  <span
                    key={`icon-${t}-${isAnimating ? animKey : 'idle'}`}
                    className={`inline-flex items-center justify-center shrink-0 w-6 h-6 ${
                      isAnimating
                        ? 'animate-nav-antigravity'
                        : active
                        ? 'scale-105'
                        : 'opacity-85 hover:opacity-100 transition-opacity'
                    }`}
                  >
                    <NavIcon name={t} active={active} className="w-6 h-6" />
                  </span>

                  <span className="hidden sm:inline tracking-tight">{TAB_CONFIG[t].label}</span>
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
