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
import Onboarding, { type OnboardingDestination } from './components/Onboarding'
import { SettingsProvider } from './context/SettingsProvider'
import { hasCompletedOnboarding, markOnboardingCompleted } from './utils/onboarding'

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
  const [showOnboarding, setShowOnboarding] = useState(() => !hasCompletedOnboarding())

  const completeOnboarding = (destination: OnboardingDestination) => {
    markOnboardingCompleted()
    setTab(destination)
    setShowOnboarding(false)
  }

  if (showOnboarding) {
    return <Onboarding onComplete={completeOnboarding} />
  }

  return (
    <div className="min-h-screen bg-bg text-ink transition-colors duration-200">
      {/* Floating top navigation for laptops and desktops */}
      <header className="pointer-events-none fixed inset-x-0 top-4 z-40 hidden justify-center px-4 md:flex">
        <nav
          className="pointer-events-auto flex items-center gap-1 rounded-full border border-line bg-surface/90 p-1.5 pr-2 shadow-[var(--shadow-float)] backdrop-blur-md"
          aria-label="Primary navigation"
        >
          <div className="flex items-center gap-2 pl-1.5 pr-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-ink">
              <Refrigerator size={18} strokeWidth={1.9} />
            </span>
            <span className="hidden font-display text-[17px] font-semibold leading-none tracking-[-0.01em] text-navy lg:inline">
              Fridge Vision
            </span>
          </div>
          <span className="mr-1 hidden h-6 w-px bg-line lg:block" aria-hidden="true" />

          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = tab === id
            const isScan = id === 'scan'

            if (isScan) {
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={[
                    'mx-0.5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink shadow-[0_4px_12px_rgba(242,166,90,0.32)] transition-colors hover:bg-primary-hover',
                    active
                      ? 'ring-2 ring-primary/35 ring-offset-2 ring-offset-surface'
                      : '',
                  ].join(' ')}
                >
                  <Icon size={20} strokeWidth={2.1} />
                  <span>{label}</span>
                </button>
              )
            }

            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-current={active ? 'page' : undefined}
                className={[
                  'inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-bg text-navy shadow-[inset_0_1px_2px_rgba(43,45,47,0.06)]'
                    : 'text-muted hover:bg-surface-hover hover:text-ink',
                ].join(' ')}
              >
                <Icon size={17} strokeWidth={active ? 2.1 : 1.8} />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>
      </header>

      {/* Compact brand header on phones */}
      <header className="flex items-center gap-2.5 px-4 pb-1 pt-4 sm:px-6 md:hidden">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-ink">
          <Refrigerator size={18} strokeWidth={1.9} />
        </span>
        <span className="font-display text-[19px] font-semibold leading-none tracking-[-0.01em] text-navy">
          Fridge Vision
        </span>
      </header>

      {/* Main content area */}
      <main
        key={tab}
        className="animate-fade-in mx-auto w-full max-w-5xl px-4 pb-32 pt-5 sm:px-6 md:px-8 md:pb-16 md:pt-28"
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
          <SettingsPage onShowOnboarding={() => setShowOnboarding(true)} />
        )}
      </main>

      {/* Floating bottom navigation for phones */}
      <nav
        className="fixed left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 md:hidden"
        style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
        aria-label="Primary navigation"
      >
        <div className="flex items-center justify-between gap-1 rounded-[26px] border border-line bg-surface/90 p-1.5 shadow-[var(--shadow-float)] backdrop-blur-md">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = tab === id
            const isScan = id === 'scan'

            if (isScan) {
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={[
                    'inline-flex h-14 min-w-[74px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[20px] bg-primary px-3 text-[11px] font-semibold leading-none text-primary-ink shadow-[0_5px_14px_rgba(242,166,90,0.35)] transition-colors hover:bg-primary-hover',
                    active
                      ? 'ring-2 ring-primary/30 ring-offset-2 ring-offset-surface'
                      : '',
                  ].join(' ')}
                >
                  <Icon size={21} strokeWidth={2.1} />
                  <span>{label}</span>
                </button>
              )
            }

            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-current={active ? 'page' : undefined}
                className={[
                  'flex min-h-12 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-[18px] px-1 text-[10.5px] font-medium leading-none transition-colors',
                  active ? 'bg-bg text-navy' : 'text-muted hover:bg-surface-hover hover:text-ink',
                ].join(' ')}
              >
                <Icon size={19} strokeWidth={active ? 2.1 : 1.8} />
                <span>{label}</span>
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
