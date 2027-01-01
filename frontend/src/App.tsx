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
import IntroAnimation from './components/IntroAnimation'
import TourPlayer from './components/TourPlayer'
import InstallTip from './components/InstallTip'
import ConnectionNotice from './components/ConnectionNotice'
import { SettingsProvider } from './context/SettingsProvider'
import { PwaInstallProvider } from './context/PwaInstallProvider'
import { SoundProvider } from './context/SoundProvider'
import { useSoundEffects } from './context/useSoundEffects'
import { useTranslation } from 'react-i18next'
import { hasCompletedOnboarding, markOnboardingCompleted } from './utils/onboarding'
import { prefersReducedMotion } from './utils/intro'

type Tab = 'inventory' | 'expiration' | 'add' | 'consume' | 'recipes' | 'settings'

const NAV_ITEMS: { id: Tab; labelKey: string; icon: LucideIcon }[] = [
  { id: 'inventory', labelKey: 'nav.inventory', icon: Refrigerator },
  { id: 'expiration', labelKey: 'nav.expiration', icon: CalendarClock },
  { id: 'add', labelKey: 'nav.add', icon: Plus },
  { id: 'consume', labelKey: 'nav.consume', icon: Utensils },
  { id: 'recipes', labelKey: 'nav.recipes', icon: BookOpen },
  { id: 'settings', labelKey: 'nav.settings', icon: Settings },
]

// Phone bottom bar: exactly five primary tabs. Settings lives behind the header gear.
const MOBILE_NAV_ITEMS = NAV_ITEMS.filter(({ id }) => id !== 'settings')

function MainContent() {
  const { t } = useTranslation()
  const { setAppMuted } = useSoundEffects()
  const tourPreview = import.meta.env.DEV && new URLSearchParams(window.location.search).has('tourDemo')
  const [tab, setTab] = useState<Tab>('inventory')
  const [recipesResetSignal, setRecipesResetSignal] = useState(0)
  const [expirationMode, setExpirationMode] = useState<ExpirationMode>('all')
  const [addMode, setAddMode] = useState<AddMode>('fridge_photo')
  const [showOnboarding, setShowOnboarding] = useState(() => !tourPreview && !hasCompletedOnboarding())
  const [introActive, setIntroActive] = useState(
    () => !tourPreview && hasCompletedOnboarding() && !prefersReducedMotion()
  )
  const [tourOpen, setTourOpen] = useState(false)

  useEffect(() => setAppMuted(tourOpen), [tourOpen, setAppMuted])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => {
      if (media.matches) setIntroActive(false)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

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
    if (!container) return
    const activeEl = mobileTabRefs.current[tab]
    if (!activeEl) {
      // Settings is opened from the header gear, not a bottom tab: hide the pill.
      setMobilePill((prev) => (prev.ready ? { ...prev, ready: false } : prev))
      return
    }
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
    if (!prefersReducedMotion()) {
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
    <>
      <div
        className={`fv-app-shell relative min-h-dvh overflow-x-clip bg-bg text-ink transition-colors duration-200${introActive ? ' fv-app-awaiting-intro' : ''}`}
        aria-hidden={introActive || undefined}
        inert={introActive ? true : undefined}
      >
        {/* Decorative olive/sage botanical corner branches stay visible during the intro */}
        <BotanicalLeaves />

        <div className="fv-app-content">
          {/* Floating top navigation for laptops and desktops */}
          <header className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top,0px))] z-40 hidden justify-center px-4 md:flex">
            <nav
              className="pointer-events-auto flex items-center gap-1 rounded-full border border-line bg-surface/92 p-1.5 pr-2 shadow-[var(--shadow-float)] backdrop-blur-md"
              aria-label={t('nav.primaryNavigation')}
            >
              <div className="flex items-center gap-2 pl-1.5 pr-2">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[11px] border border-primary-border bg-surface shadow-[var(--shadow-card)]">
                  <BrandMark className="h-full w-full object-cover" />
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

                {NAV_ITEMS.map(({ id, labelKey, icon: Icon }) => {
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
                        if (id === 'recipes' && tab === 'recipes') {
                          setRecipesResetSignal((value) => value + 1)
                        }
                        setTab(id)
                      }}
                      aria-current={active ? 'page' : undefined}
                      data-sound="page"
                      className={[
                        'relative z-10 inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-sm transition-colors duration-200 lg:gap-2 lg:px-3.5',
                        active
                          ? 'font-semibold text-[#59664B] dark:text-[#1E2319]'
                          : 'font-medium text-muted hover:bg-peach/65 hover:text-navy dark:hover:bg-surface-hover dark:hover:text-ink',
                      ].join(' ')}
                    >
                      <Icon size={17} strokeWidth={active ? 2.15 : 1.8} />
                      <span>{t(labelKey)}</span>
                    </button>
                  )
                })}
              </div>
            </nav>
          </header>

          {/* Top safe-area scrim on phones: keeps scrolled content out of the clock/notch
              while extending the exact theme background edge-to-edge at y=0. */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 z-30 h-[env(safe-area-inset-top,0px)] bg-bg/92 backdrop-blur-md md:hidden"
          />

          {/* Main content area */}
          <main
            key={tab}
            className="fv-main fv-safe-x animate-fade-in relative z-10 mx-auto w-full max-w-5xl"
          >
            <InstallTip />
            {tab === 'inventory' ? (
              <InventoryPage
                onOpenSettings={() => setTab('settings')}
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
                onOpenSettings={() => setTab('settings')}
                onViewInventory={() => setTab('inventory')}
              />
            ) : tab === 'add' ? (
              <AddPage
                initialMode={addMode}
                onOpenSettings={() => setTab('settings')}
                onViewInventory={() => setTab('inventory')}
              />
            ) : tab === 'consume' ? (
              <ConsumePage
                onOpenSettings={() => setTab('settings')}
                onNavigateToAdd={() => {
                  setAddMode('manual')
                  setTab('add')
                }}
              />
            ) : tab === 'recipes' ? (
              <RecipesPage
                onOpenSettings={() => setTab('settings')}
                resetSignal={recipesResetSignal}
              />
            ) : (
              <SettingsPage
                onOpenSettings={() => setTab('settings')}
                onShowOnboarding={() => setShowOnboarding(true)}
                onWatchTour={() => setTourOpen(true)}
              />
            )}
          </main>

          {/* Rounded elevated app-style bottom dock for phones (five primary tabs) */}
          <nav
            className="fv-mobile-nav fixed inset-x-0 bottom-0 z-40 md:hidden"
            aria-label={t('nav.primaryNavigation')}
          >
            <div
              ref={mobileContainerRef}
              className="relative mx-auto flex max-w-lg items-center justify-between gap-0.5"
            >
              {/* Shared sliding active pill */}
              <span
                aria-hidden="true"
                className="fv-nav-pill pointer-events-none absolute inset-y-0 left-0 rounded-[20px] bg-primary shadow-[0_3px_10px_rgba(89,102,75,0.22)]"
                style={{
                  width: `${mobilePill.width}px`,
                  transform: `translate3d(${mobilePill.left}px, 0, 0)`,
                  opacity: mobilePill.ready ? 1 : 0,
                }}
              />

              {MOBILE_NAV_ITEMS.map(({ id, labelKey, icon: Icon }) => {
                const active = tab === id

                return (
                  <button
                    key={id}
                    ref={(el) => {
                      mobileTabRefs.current[id] = el
                    }}
                    type="button"
                    onClick={() => {
                      if (id === 'recipes' && tab === 'recipes') {
                        setRecipesResetSignal((value) => value + 1)
                      }
                      setTab(id)
                    }}
                    aria-current={active ? 'page' : undefined}
                    data-sound="page"
                    className={[
                      'relative z-10 flex min-h-[60px] min-w-0 flex-1 cursor-pointer touch-manipulation flex-col items-center justify-center gap-1 rounded-[20px] px-0.5 text-[10.5px] leading-none tracking-[-0.01em] whitespace-nowrap transition-colors duration-200 min-[400px]:text-[11px]',
                      active
                        ? 'font-semibold text-[#59664B] dark:text-[#1E2319]'
                        : 'font-medium text-muted hover:bg-peach/65 hover:text-navy dark:hover:bg-surface-hover dark:hover:text-ink',
                    ].join(' ')}
                  >
                    <Icon size={20} strokeWidth={active ? 2.2 : 1.8} />
                    <span>{t(labelKey)}</span>
                  </button>
                )
              })}
            </div>
          </nav>
          <TourPlayer open={tourOpen} onClose={() => setTourOpen(false)} />
        </div>
      </div>
      {introActive && <IntroAnimation onDone={() => setIntroActive(false)} />}
    </>
  )
}

export default function App() {
  return (
    <SettingsProvider>
      <PwaInstallProvider>
        <SoundProvider>
          <MainContent />
        </SoundProvider>
        <ConnectionNotice />
      </PwaInstallProvider>
    </SettingsProvider>
  )
}
