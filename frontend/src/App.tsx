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
    if (tab !== t) {
      setTab(t)
    }
    setAnimatingTab(t)
    setAnimKey((prev) => prev + 1)
  }

  return (
    <div className="min-h-screen bg-[#f8f7f4] text-gray-900 transition-colors duration-300 dark:bg-[#0f1319] dark:text-gray-100">
      {/* ── Main content with Snappy Duolingo-style Page Transitions ── */}
      <main key={tab} className="animate-duo-slide-up mx-auto max-w-2xl px-4 py-6 pb-28">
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

      {/* ── Bottom Nav Bar ────────────── */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-gray-200/80 bg-white/95 backdrop-blur-md transition-all dark:border-white/6 dark:bg-[#161b27]/95"
        aria-label="Main navigation"
      >
        <div className="mx-auto flex max-w-2xl items-center justify-around px-2 py-2 pb-[env(safe-area-inset-bottom,0px)]">
          {(Object.keys(TAB_CONFIG) as Tab[]).map((t) => {
            const active = tab === t
            const isAnimating = animatingTab === t
            return (
              <button
                key={t}
                type="button"
                className={`duo-tab flex flex-col items-center gap-0.5 px-3 py-1.5 text-[10px] font-extrabold relative cursor-pointer min-w-0 ${
                  active ? 'duo-tab-active' : 'duo-tab-inactive'
                }`}
                onClick={() => handleTabClick(t)}
                aria-current={active ? 'page' : undefined}
              >
                {/* Duolingo-style celebration sparks on active tab */}
                {active && <NavSparks key={`sparks-${t}-${animKey}`} />}

                {/* 3D Dimensional Nav Icon with Antigravity / Door / Toss / Flash / Book animation */}
                <span
                  className={`inline-flex items-center justify-center shrink-0 w-7 h-7 ${
                    isAnimating && t !== 'inventory' && t !== 'add' && t !== 'scan' && t !== 'recipes'
                      ? 'animate-nav-antigravity'
                      : active
                      ? 'scale-105'
                      : 'opacity-75 hover:opacity-100 transition-opacity'
                  }`}
                >
                  <NavIcon name={t} active={active} className="w-7 h-7" animKey={animKey} />
                </span>

                <span className="tracking-tight leading-none">{TAB_CONFIG[t].label}</span>
              </button>
            )
          })}
        </div>
      </nav>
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
