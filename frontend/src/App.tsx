import { useState } from 'react'
import {
  BookOpen,
  Camera,
  Plus,
  Refrigerator,
  Settings,
  type LucideIcon,
} from 'lucide-react'
import InventoryPage from './pages/InventoryPage'
import AddItemPage from './pages/AddItemPage'
import ScanPage from './pages/ScanPage'
import RecipesPage from './pages/RecipesPage'
import SettingsPage from './pages/SettingsPage'
import { SettingsProvider } from './context/SettingsProvider'

type Tab = 'inventory' | 'add' | 'scan' | 'recipes' | 'settings'

const NAV_ITEMS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'inventory', label: 'Inventory', icon: Refrigerator },
  { id: 'add', label: 'Add', icon: Plus },
  { id: 'scan', label: 'Scan', icon: Camera },
  { id: 'recipes', label: 'Recipes', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
]

function MainContent() {
  const [tab, setTab] = useState<Tab>('inventory')

  return (
    <div className="min-h-screen bg-bg text-ink transition-colors duration-200 md:flex">
      {/* Desktop side navigation */}
      <aside
        className="hidden md:flex md:w-60 md:shrink-0 md:flex-col md:border-r md:border-line md:bg-surface md:sticky md:top-0 md:h-screen"
        aria-label="Primary navigation"
      >
        <div className="flex items-center gap-2.5 px-5 py-6">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] bg-primary text-primary-ink">
            <Refrigerator size={19} strokeWidth={1.9} />
          </span>
          <div>
            <p className="text-[15px] font-semibold tracking-tight text-navy leading-tight">
              Fridge Vision
            </p>
            <p className="text-[11px] text-muted leading-tight">Kitchen inventory</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = tab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-current={active ? 'page' : undefined}
                className={[
                  'flex w-full items-center gap-3 rounded-[12px] px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer',
                  active
                    ? 'bg-primary text-primary-ink shadow-[var(--shadow-card)]'
                    : 'text-muted hover:bg-surface-hover hover:text-ink',
                ].join(' ')}
              >
                <Icon size={18} strokeWidth={active ? 2.1 : 1.75} />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>

        <div className="border-t border-line px-5 py-4 text-xs text-muted">
          Warm, calm kitchen tracking
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 min-w-0">
        {/* Mobile header */}
        <header className="sticky top-0 z-20 flex items-center gap-2.5 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur-sm md:hidden">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-[9px] bg-primary text-primary-ink">
            <Refrigerator size={15} strokeWidth={2} />
          </span>
          <span className="text-sm font-semibold text-navy">Fridge Vision</span>
        </header>

        <main
          key={tab}
          className="animate-fade-in mx-auto w-full max-w-4xl px-4 py-6 pb-24 sm:px-6 md:px-10 md:py-8 md:pb-12"
        >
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

      {/* Mobile bottom navigation */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-line bg-surface/95 backdrop-blur-sm md:hidden"
        aria-label="Mobile navigation"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1.5 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom,0px))]">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = tab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-current={active ? 'page' : undefined}
                className={[
                  'flex flex-col items-center justify-center gap-1 rounded-[12px] py-2 text-[11px] font-medium transition-colors cursor-pointer',
                  active
                    ? 'bg-primary text-primary-ink'
                    : 'text-muted hover:text-ink',
                ].join(' ')}
              >
                <Icon size={18} strokeWidth={active ? 2.1 : 1.75} />
                <span className="leading-none">{label}</span>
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
