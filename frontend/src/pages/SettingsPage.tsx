import { useMemo, useState } from 'react'
import { Monitor, Moon, Play, Sun, Volume2, VolumeX } from 'lucide-react'
import { useSettings } from '../context/useSettings'
import { useInventory } from '../hooks/useInventory'
import { usePageHowTo } from '../hooks/usePageHowTo'
import { CATEGORIES } from '../api/types'
import { normalizeCategory } from '../utils/categories'
import { EXPIRATION_BUCKET_ORDER, EXPIRATION_BUCKETS } from '../utils/expiration'
import { resetAllHowTos, SETTINGS_HOWTO_STORAGE_KEY } from '../utils/howTo'
import { Card, Button, Switch } from '../components/ui'
import HowToHelpButton from '../components/HowToHelpButton'
import SettingsHowToTour from '../components/SettingsHowTo'
import type { ThemeMode } from '../context/context'
import { SOUND_PREVIEWS } from '../audio/soundEffects'
import { useSoundEffects } from '../context/useSoundEffects'

const THEME_OPTIONS: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
]

interface Props {
  onShowOnboarding: () => void
  onWatchTour: () => void
}

export default function SettingsPage({ onShowOnboarding, onWatchTour }: Props) {
  const {
    theme,
    setTheme,
    sortByCategory,
    toggleSortByCategory,
    disabledCategories,
    toggleCategory,
    setAllCategoriesEnabled,
    isCategoryActive,
  } = useSettings()

  const { items } = useInventory()
  const { enabled: soundsEnabled, setEnabled: setSoundsEnabled, volume: soundVolume, setVolume: setSoundVolume, playSound } = useSoundEffects()
  const { showHowTo, openHowTo, closeHowTo } = usePageHowTo(SETTINGS_HOWTO_STORAGE_KEY)
  const [howTosReset, setHowTosReset] = useState(false)

  const handleResetHowTos = () => {
    resetAllHowTos()
    setHowTosReset(true)
  }

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const cat of CATEGORIES) counts[cat] = 0
    for (const item of items) {
      const normalized = normalizeCategory(item.category)
      counts[normalized] = (counts[normalized] ?? 0) + 1
    }
    return counts
  }, [items])

  const activeCount = CATEGORIES.filter((c) => !disabledCategories.includes(c)).length
  const allEnabled = activeCount === CATEGORIES.length
  const noneEnabled = activeCount === 0

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold leading-none tracking-[-0.02em] text-navy">Settings</h1>
          <p className="mt-1 text-sm text-muted">
            Appearance and inventory preferences.
          </p>
        </div>
        <HowToHelpButton
          onClick={openHowTo}
          label="Replay settings how-to guide"
          className="mt-0.5"
        />
      </div>

      {/* Appearance */}
      <section className="space-y-2">
        <h2 className="px-1 text-[13px] font-semibold text-muted">
          Appearance
        </h2>
        <Card className="divide-y divide-line overflow-hidden">
          <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-ink">Theme</p>
              <p className="text-xs text-muted">
                Light is the default for new visitors.
              </p>
            </div>
            <div
              className="inline-grid grid-cols-3 rounded-[10px] border border-line bg-bg/80 p-1"
              role="radiogroup"
              aria-label="Theme mode"
            >
              {THEME_OPTIONS.map(({ id, label, icon: Icon }) => {
                const active = theme === id
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setTheme(id)}
                    className={[
                      'inline-flex items-center justify-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      active
                        ? 'bg-primary text-primary-ink shadow-[var(--shadow-card)]'
                        : 'text-muted hover:text-ink',
                    ].join(' ')}
                  >
                    <Icon size={13} strokeWidth={1.9} />
                    <span>{label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </Card>
      </section>

      {/* Sounds */}
      <section className="space-y-2">
        <h2 className="px-1 text-[13px] font-semibold text-muted">Sounds</h2>
        <Card className="divide-y divide-line overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              {soundsEnabled ? <Volume2 size={16} className="text-forest-soft-ink" /> : <VolumeX size={16} className="text-muted" />}
              <div>
                <p className="text-sm font-medium text-ink">Sound effects</p>
                <p className="text-xs text-muted">Soft, original kitchen and garden sounds.</p>
              </div>
            </div>
            <Switch checked={soundsEnabled} onChange={() => setSoundsEnabled(!soundsEnabled)} label="App sound effects" />
          </div>
          <label className="flex items-center gap-4 px-4 py-3.5">
            <span className="w-14 shrink-0 text-xs font-medium text-muted">Volume</span>
            <input
              aria-label="Sound volume"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={soundVolume}
              disabled={!soundsEnabled}
              onChange={(event) => setSoundVolume(Number(event.target.value))}
              className="h-2 min-w-0 flex-1 accent-[var(--color-forest)] disabled:opacity-40"
            />
            <span className="w-9 text-right text-xs tabular-nums text-muted">{Math.round(soundVolume * 100)}%</span>
          </label>
        </Card>
        <h3 className="px-1 pt-2 text-[13px] font-semibold text-muted">Preview sounds</h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SOUND_PREVIEWS.map(({ name, label, detail }) => (
            <Card key={name} className="flex items-center justify-between gap-3 px-3.5 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">{label}</p>
                <p className="text-xs text-muted">{detail}</p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                data-sound="none"
                disabled={!soundsEnabled}
                aria-label={`Preview ${label}`}
                onClick={() => playSound(name)}
              >
                <Play size={13} fill="currentColor" />
                Preview
              </Button>
            </Card>
          ))}
        </div>
      </section>

      {/* Getting started */}
      <section className="space-y-2">
        <h2 className="px-1 text-[13px] font-semibold text-muted">
          Getting started
        </h2>
        <Card className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-ink">App tour</p>
            <p className="text-xs text-muted">
              Watch a quick walkthrough of Fridge Vision.
            </p>
          </div>
          <Button variant="secondary" size="sm" data-sound="none" onClick={onWatchTour}>
            <Play size={14} fill="currentColor" />
            Watch app tour
          </Button>
        </Card>
        <Card className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-ink">Onboarding tour</p>
            <p className="text-xs text-muted">
              Replay the welcome screen and three quick tips.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={onShowOnboarding}>
            Show onboarding
          </Button>
        </Card>
        <Card className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-ink">Page how-tos</p>
            <p className="text-xs text-muted">
              Show each page's quick guide again on your next visit.
            </p>
            {howTosReset && (
              <p className="mt-1 text-xs font-medium text-forest-soft-ink">
                All how-tos reset.
              </p>
            )}
          </div>
          <Button variant="secondary" size="sm" onClick={handleResetHowTos}>
            Reset all how-tos
          </Button>
        </Card>
      </section>

      {/* Inventory */}
      <section className="space-y-2">
        <h2 className="px-1 text-[13px] font-semibold text-muted">
          Inventory
        </h2>
        <Card className="divide-y divide-line overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-ink">Group by category</p>
              <p className="text-xs text-muted">
                Organize items into collapsible category sections.
              </p>
            </div>
            <Switch
              checked={sortByCategory}
              onChange={toggleSortByCategory}
              label="Group items by category"
            />
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-bg/40">
            <p className="text-xs font-medium text-muted">
              Categories shown ({activeCount} of {CATEGORIES.length})
            </p>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                data-sound="tap"
                disabled={allEnabled}
                onClick={() => setAllCategoriesEnabled([...CATEGORIES], true)}
                className="font-medium text-navy hover:underline disabled:opacity-40 disabled:no-underline cursor-pointer disabled:cursor-default"
              >
                All on
              </button>
              <span className="text-line-strong" aria-hidden="true">·</span>
              <button
                type="button"
                data-sound="tap"
                disabled={noneEnabled}
                onClick={() => setAllCategoriesEnabled([...CATEGORIES], false)}
                className="font-medium text-muted hover:text-ink hover:underline disabled:opacity-40 disabled:no-underline cursor-pointer disabled:cursor-default"
              >
                All off
              </button>
            </div>
          </div>

          {CATEGORIES.map((category) => {
            const enabled = isCategoryActive(category)
            const count = categoryCounts[category] ?? 0
            return (
              <div
                key={category}
                className="flex items-center justify-between gap-4 px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`truncate text-sm font-medium ${
                      enabled ? 'text-ink' : 'text-muted'
                    }`}
                  >
                    {category}
                  </span>
                  <span className="text-xs text-muted tabular-nums">{count}</span>
                </div>
                <Switch
                  checked={enabled}
                  onChange={() => toggleCategory(category)}
                  label={`Show ${category}`}
                />
              </div>
            )
          })}
        </Card>
      </section>

      {/* Compact expiration color legend */}
      <section className="space-y-2">
        <h2 className="px-1 text-[13px] font-semibold text-muted">
          Expiration colors
        </h2>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1 pt-0.5 text-xs text-muted">
          {EXPIRATION_BUCKET_ORDER.map((bucket) => {
            const meta = EXPIRATION_BUCKETS[bucket]
            return (
              <span key={bucket} className="inline-flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} aria-hidden="true" />
                <span>{meta.label}</span>
              </span>
            )
          })}
        </div>
      </section>
      {showHowTo && <SettingsHowToTour onClose={closeHowTo} />}
    </div>
  )
}
