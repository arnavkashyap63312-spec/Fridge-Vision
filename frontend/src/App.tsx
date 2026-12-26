import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  BookOpen,
  CalendarClock,
  Plus,
  Refrigerator,
  Settings,
  Utensils,
  type LucideIcon,
} from 'lucide-react'
import InventoryPage from './pages/InventoryPage'
import ExpirationPage, { type ExpirationMode } from './pages/ExpirationPage'
import AddPage, { type AddMode } from './pages/AddPage'
import ConsumePage from './pages/ConsumePage'
import RecipesPage from './pages/RecipesPage'
import SettingsPage from './pages/SettingsPage'
import Onboarding, { type OnboardingDestination } from './components/Onboarding'
import BotanicalLeaves from './components/BotanicalLeaves'
import BrandMark from './components/BrandMark'
import TourPlayer from './components/TourPlayer'
import { SettingsProvider } from './context/SettingsProvider'
import { SoundProvider } from './context/SoundProvider'
import { useSoundEffects } from './context/useSoundEffects'
import { hasCompletedOnboarding, markOnboardingCompleted } from './utils/onboarding'

type Tab = 'inventory' | 'expiration' | 'add' | 'consume' | 'recipes' | 'settings'

const NAV_ITEMS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'inventory', label: 'Inventory', icon: Refrigerator },
  { id: 'expiration', label: 'Expiration', icon: CalendarClock },
  { id: 'add', label: 'Add', icon: Plus },
  { id: 'consume', label: 'Consume', icon: Utensils },
  { id: 'recipes', label: 'Recipes', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
]

function MainContent() {
  const { setAppMuted, playSound } = useSoundEffects()
  const tourPreview = import.meta.env.DEV && new URLSearchParams(window.location.search).has('tourDemo')
  const [tab, setTab] = useState<Tab>('inventory')
  const [expirationMode, setExpirationMode] = useState<ExpirationMode>('all')
  const [addMode, setAddMode] = useState<AddMode>('fridge_photo')
  const [showOnboarding, setShowOnboarding] = useState(() => !tourPreview && !hasCompletedOnboarding())
  const [introActive, setIntroActive] = useState(() =>
    !tourPreview &&
    hasCompletedOnboarding() &&
    typeof window !== 'undefined' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const [tourOpen, setTourOpen] = useState(false)

  useEffect(() => setAppMuted(tourOpen), [tourOpen, setAppMuted])

  useEffect(() => {
    if (introActive) playSound('intro')
  }, [introActive, playSound])

  useEffect(() => {
    if (!introActive) return
    // Failsafe: the page becomes fully interactive even if an animation is interrupted.
    const timeout = window.setTimeout(() => setIntroActive(false), 3400)
    return () => window.clearTimeout(timeout)
  }, [introActive])

  const desktopTabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({})
  const desktopContainerRef = useRef<HTMLDivElement | null>(null)
  const [desktopPill, setDesktopPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  })

  const mobileTabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({})
  const mobileContainerRef = useRef<HTMLDivElement | null>(null)
  const [mobilePill, setMobilePill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  })

  const updateDesktopPill = useCallback(() => {
    const container = desktopContainerRef.current
    const activeEl = desktopTabRefs.current[tab]
    if (!container || !activeEl) return
    const containerRect = container.getBoundingClientRect()
    const elRect = activeEl.getBoundingClientRect()
    if (elRect.width === 0) return
    setDesktopPill({
      left: elRect.left - containerRect.left,
      width: elRect.width,
      ready: true,
    })
  }, [tab])

  const updateMobilePill = useCallback(() => {
    const container = mobileContainerRef.current
    const activeEl = mobileTabRefs.current[tab]
    if (!container || !activeEl) return
    const containerRect = container.getBoundingClientRect()
    const elRect = activeEl.getBoundingClientRect()
    if (elRect.width === 0) return
    setMobilePill({
      left: elRect.left - containerRect.left,
      width: elRect.width,
      ready: true,
    })
  }, [tab])

  useLayoutEffect(() => {
    if (showOnboarding) return
    updateDesktopPill()
    updateMobilePill()

    const observer = new ResizeObserver(() => {
      updateDesktopPill()
      updateMobilePill()
    })

    if (desktopContainerRef.current) observer.observe(desktopContainerRef.current)
    if (mobileContainerRef.current) observer.observe(mobileContainerRef.current)
    window.addEventListener('resize', updateDesktopPill)
    window.addEventListener('resize', updateMobilePill)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateDesktopPill)
      window.removeEventListener('resize', updateMobilePill)
    }
  }, [showOnboarding, updateDesktopPill, updateMobilePill])

  const completeOnboarding = (destination: OnboardingDestination) => {
    markOnboardingCompleted()
    if (destination === 'scan') {
      setAddMode('fridge_photo')
      setTab('add')
    } else {
      setTab('inventory')
    }
    setShowOnboarding(false)
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIntroActive(true)
    }
  }

  if (showOnboarding) {
    return (
      <>
        <Onboarding onComplete={completeOnboarding} onWatchTour={() => setTourOpen(true)} />
        <TourPlayer open={tourOpen} onClose={() => setTourOpen(false)} />
      </>
    )
  }

  return (
    <div
      className={`relative min-h-screen overflow-x-clip bg-bg text-ink transition-colors duration-200${introActive ? ' fv-intro' : ''}`}
      onPointerDownCapture={() => {
        if (introActive) setIntroActive(false)
      }}
    >
      {/* Decorative olive/sage botanical corner branches */}
      <BotanicalLeaves />

      {/* Floating top navigation for laptops and desktops */}
      <header className="fv-intro-nav pointer-events-none fixed inset-x-0 top-4 z-40 hidden justify-center px-4 md:flex">
        <nav
          className="pointer-events-auto flex items-center gap-1 rounded-full border border-line bg-surface/92 p-1.5 pr-2 shadow-[var(--shadow-float)] backdrop-blur-md"
          aria-label="Primary navigation"
        >
          <div className="flex items-center gap-2 pl-1.5 pr-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-navy dark:text-primary-ink">
              <BrandMark className="h-8 w-8" />
            </span>
            <span className="hidden font-display text-[17px] font-semibold leading-none tracking-[-0.01em] text-navy lg:inline">
              Fridge Vision
            </span>
          </div>
          <span className="mr-1 hidden h-6 w-px bg-line lg:block" aria-hidden="true" />

          <div ref={desktopContainerRef} className="relative flex items-center gap-1">
            {/* Shared sliding active pill */}
            <span
              aria-hidden="true"
              className="fv-nav-pill pointer-events-none absolute inset-y-0 left-0 rounded-full bg-primary shadow-[0_2px_8px_rgba(89,102,75,0.2)]"
              style={{
                width: `${desktopPill.width}px`,
                transform: `translate3d(${desktopPill.left}px, 0, 0)`,
                opacity: desktopPill.ready ? 1 : 0,
              }}
            />

            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = tab === id

              return (
                <button
                  key={id}
                  ref={(el) => {
                    desktopTabRefs.current[id] = el
                  }}
                  type="button"
                  onClick={() => {
                    if (id === 'expiration') setExpirationMode('all')
                    if (id === 'add') setAddMode('fridge_photo')
                    setTab(id)
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={[
                    'relative z-10 inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-sm transition-colors duration-200 lg:gap-2 lg:px-3.5',
                    active
                      ? 'font-semibold text-[#59664B] dark:text-[#1E2319]'
                      : 'font-medium text-muted hover:bg-peach/65 hover:text-navy dark:hover:bg-surface-hover dark:hover:text-ink',
                  ].join(' ')}
                >
                  <Icon size={17} strokeWidth={active ? 2.15 : 1.8} />
                  <span>{label}</span>
                </button>
              )
            })}
          </div>
        </nav>
      </header>

      {/* Compact brand header on phones */}
      <header className="fv-intro-nav relative z-10 flex items-center gap-2.5 px-4 pb-1 pt-4 sm:px-6 md:hidden">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-navy dark:text-primary-ink">
          <BrandMark className="h-8 w-8" />
        </span>
        <span className="font-display text-[19px] font-semibold leading-none tracking-[-0.01em] text-navy">
          Fridge Vision
        </span>
      </header>

      {/* Main content area */}
      <main
        key={tab}
        className="fv-intro-content animate-fade-in relative z-10 mx-auto w-full max-w-5xl px-4 pb-32 pt-5 sm:px-6 md:px-8 md:pb-16 md:pt-28"
      >
        {tab === 'inventory' ? (
          <InventoryPage
            onNavigateToAdd={() => {
              setAddMode('manual')
              setTab('add')
            }}
            onNavigateToEstimate={() => {
              setExpirationMode('estimate')
              setTab('expiration')
            }}
          />
        ) : tab === 'expiration' ? (
          <ExpirationPage
            initialMode={expirationMode}
            onViewInventory={() => setTab('inventory')}
          />
        ) : tab === 'add' ? (
          <AddPage
            initialMode={addMode}
            onViewInventory={() => setTab('inventory')}
          />
        ) : tab === 'consume' ? (
          <ConsumePage
            onNavigateToAdd={() => {
              setAddMode('manual')
              setTab('add')
            }}
          />
        ) : tab === 'recipes' ? (
          <RecipesPage />
        ) : (
          <SettingsPage onShowOnboarding={() => setShowOnboarding(true)} onWatchTour={() => setTourOpen(true)} />
        )}
      </main>

      {/* Floating bottom navigation for phones */}
      <nav
        className="fv-intro-nav fixed left-1/2 z-40 w-[calc(100%-0.75rem)] max-w-lg -translate-x-1/2 md:hidden"
        style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
        aria-label="Primary navigation"
      >
        <div
          ref={mobileContainerRef}
          className="relative flex items-center justify-between gap-0 rounded-[24px] border border-line bg-surface/92 p-1 shadow-[var(--shadow-float)] backdrop-blur-md"
        >
          {/* Shared sliding active pill */}
          <span
            aria-hidden="true"
            className="fv-nav-pill pointer-events-none absolute inset-y-1 left-0 rounded-[18px] bg-primary shadow-[0_2px_8px_rgba(89,102,75,0.2)]"
            style={{
              width: `${mobilePill.width}px`,
              transform: `translate3d(${mobilePill.left}px, 0, 0)`,
              opacity: mobilePill.ready ? 1 : 0,
            }}
          />

          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = tab === id

            return (
              <button
                key={id}
                ref={(el) => {
                  mobileTabRefs.current[id] = el
                }}
                type="button"
                onClick={() => setTab(id)}
                aria-current={active ? 'page' : undefined}
                className={[
                  'relative z-10 flex min-h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-[18px] px-0.5 text-[9.5px] leading-none tracking-[-0.01em] whitespace-nowrap transition-colors duration-200 min-[360px]:text-[10px] min-[420px]:text-[10.5px]',
                  active
                    ? 'font-semibold text-[#59664B] dark:text-[#1E2319]'
                    : 'font-medium text-muted hover:bg-peach/65 hover:text-navy dark:hover:bg-surface-hover dark:hover:text-ink',
                ].join(' ')}
              >
                <Icon size={17} strokeWidth={active ? 2.15 : 1.8} />
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      </nav>
      <TourPlayer open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  )
}

export default function App() {
  return (
    <SettingsProvider>
      <SoundProvider>
        <MainContent />
      </SoundProvider>
    </SettingsProvider>
  )
}
