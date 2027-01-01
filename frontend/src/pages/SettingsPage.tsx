import { useEffect, useMemo, useState } from 'react'
import { Monitor, Moon, Play, Sun, Volume2, VolumeX } from 'lucide-react'
import { useSettings } from '../context/useSettings'
import { useInventory } from '../hooks/useInventory'
import { usePageHowTo } from '../hooks/usePageHowTo'
import { CATEGORIES } from '../api/types'
import { getCategoryLabel, normalizeCategory } from '../utils/categories'
import { EXPIRATION_BUCKET_ORDER, EXPIRATION_BUCKETS } from '../utils/expiration'
import { resetAllHowTos, SETTINGS_HOWTO_STORAGE_KEY } from '../utils/howTo'
import { Card, Button, Switch, selectClassName } from '../components/ui'
import HowToHelpButton from '../components/HowToHelpButton'
import MobileSettingsButton from '../components/MobileSettingsButton'
import SettingsHowToTour from '../components/SettingsHowTo'
import InstallAppCard from '../components/InstallAppCard'
import AppIconPicker from '../components/AppIconPicker'
import type { ThemeMode } from '../context/context'
import { useTranslation } from 'react-i18next'
import { SUPPORTED_LANGUAGES } from '../i18n'
import { useSoundEffects } from '../context/useSoundEffects'
import type { AudioCheckResult, AudioStatusState } from '../context/soundContext'

const THEME_OPTIONS: { id: ThemeMode; labelKey: string; icon: typeof Sun }[] = [
  { id: 'light', labelKey: 'settings.themeLight', icon: Sun },
  { id: 'dark', labelKey: 'settings.themeDark', icon: Moon },
  { id: 'system', labelKey: 'settings.themeSystem', icon: Monitor },
]

const AUDIO_STATE_KEYS: Record<AudioStatusState, string> = {
  running: 'settingsExtra.soundCheckAudioRunning',
  suspended: 'settingsExtra.soundCheckAudioSuspended',
  interrupted: 'settingsExtra.soundCheckAudioInterrupted',
  closed: 'settingsExtra.soundCheckAudioClosed',
  'not-started': 'settingsExtra.soundCheckAudioNotStarted',
  unsupported: 'settingsExtra.soundCheckAudioUnsupported',
}

interface Props {
  onOpenSettings?: () => void
  onShowOnboarding: () => void
  onWatchTour: () => void
}

export default function SettingsPage({ onOpenSettings, onShowOnboarding, onWatchTour }: Props) {
  const { t, i18n } = useTranslation()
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
  const {
    enabled: soundsEnabled,
    setEnabled: setSoundsEnabled,
    volume: soundVolume,
    setVolume: setSoundVolume,
    playSoundCheck,
    getAudioStatus,
  } = useSoundEffects()
  const { showHowTo, openHowTo, closeHowTo } = usePageHowTo(SETTINGS_HOWTO_STORAGE_KEY)
  const [howTosReset, setHowTosReset] = useState(false)
  const [soundCheckChecking, setSoundCheckChecking] = useState(false)
  const [soundCheckResult, setSoundCheckResult] = useState<AudioCheckResult | null>(null)
  const hasSoundCheckResult = soundCheckResult !== null

  const handleSoundCheck = async () => {
    setSoundCheckChecking(true)
    try {
      const result = await playSoundCheck()
      setSoundCheckResult(result)
    } finally {
      setSoundCheckChecking(false)
    }
  }

  useEffect(() => {
    if (!hasSoundCheckResult) return
    const timer = window.setInterval(() => {
      setSoundCheckResult((prev) => (prev ? { ...getAudioStatus(), played: prev.played } : prev))
    }, 800)
    return () => window.clearInterval(timer)
  }, [hasSoundCheckResult, getAudioStatus])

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
    <div className="mx-auto max-w-2xl space-y-4 sm:space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-semibold leading-none tracking-[-0.02em] text-navy sm:text-3xl">{t('settings.title')}</h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            {t('settings.subtitle')}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <HowToHelpButton
            onClick={openHowTo}
            label={t('settings.replaySettingsGuide')}
            className="max-md:h-10 max-md:w-10"
          />
          <MobileSettingsButton onClick={onOpenSettings} active />
        </div>
      </div>

      {/* Appearance */}
      <section className="space-y-2">
        <h2 className="px-1 text-[13px] font-semibold text-muted">
          {t('settings.appearance')}
        </h2>
        <Card className="divide-y divide-line overflow-hidden">
          <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-ink">{t('settings.theme')}</p>
              <p className="text-xs text-muted">
                {t('settings.themeLightDefault')}
              </p>
            </div>
            <div
              className="inline-grid grid-cols-3 rounded-[10px] border border-line bg-bg/80 p-1"
              role="radiogroup"
              aria-label={t('settingsExtra.themeMode')}
            >
              {THEME_OPTIONS.map(({ id, labelKey, icon: Icon }) => {
                const active = theme === id
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setTheme(id)}
                    className={[
                      'inline-flex max-md:min-h-11 items-center justify-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      active
                        ? 'bg-primary text-primary-ink shadow-[var(--shadow-card)]'
                        : 'text-muted hover:text-ink',
                    ].join(' ')}
                  >
                    <Icon size={13} strokeWidth={1.9} />
                    <span>{t(labelKey)}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </Card>
      </section>

      {/* Home screen app icon */}
      <section className="space-y-2">
        <h2 className="px-1 text-[13px] font-semibold text-muted">
          {t('pwa.appIconSection')}
        </h2>
        <Card className="px-4 py-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink">{t('pwa.appIcon')}</p>
              <p className="text-xs text-muted">{t('pwa.appIconDesc')}</p>
              <p className="mt-1 text-xs text-muted">{t('pwa.appIconIosNote')}</p>
            </div>
            <AppIconPicker className="shrink-0 self-start sm:self-center" />
          </div>
        </Card>
      </section>

      {/* Language */}
      <section className="space-y-2">
        <h2 className="px-1 text-[13px] font-semibold text-muted">
          {t('settings.language')}
        </h2>
        <Card className="divide-y divide-line overflow-hidden">
          <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-ink">{t('settings.languageLabel')}</p>
              <p className="text-xs text-muted">{t('settings.languageDesc')}</p>
            </div>
            <select
              value={i18n.language}
              onChange={(e) => {
                const next = e.target.value
                i18n.changeLanguage(next)
                localStorage.setItem('fv_language', next)
              }}
              aria-label={t('settings.languageLabel')}
              className={`${selectClassName} sm:w-auto sm:min-w-[10rem]`}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.native}
                </option>
              ))}
            </select>
          </div>
        </Card>
      </section>
      <InstallAppCard />
      <section className="space-y-2">
        <h2 className="px-1 text-[13px] font-semibold text-muted">{t('settings.sounds')}</h2>
        <Card className="divide-y divide-line overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              {soundsEnabled ? <Volume2 size={16} className="text-forest-soft-ink" /> : <VolumeX size={16} className="text-muted" />}
              <div>
                <p className="text-sm font-medium text-ink">{t('settings.soundEffects')}</p>
                <p className="text-xs text-muted">{t('settings.soundEffectsDesc')}</p>
              </div>
            </div>
            <Switch checked={soundsEnabled} onChange={() => setSoundsEnabled(!soundsEnabled)} label={t('settingsExtra.soundEffectsSwitch')} soundToggle />
          </div>
          <label className="flex items-center gap-4 px-4 py-3.5">
            <span className="w-14 shrink-0 text-xs font-medium text-muted">{t('settings.volume')}</span>
            <input
              aria-label={t('settingsExtra.soundVolume')}
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={soundVolume}
              disabled={!soundsEnabled}
              onChange={(event) => setSoundVolume(Number(event.target.value))}
              className="h-11 min-w-0 flex-1 accent-[var(--color-forest)] disabled:opacity-40 sm:h-2"
            />
            <span className="w-9 text-right text-xs tabular-nums text-muted">{Math.round(soundVolume * 100)}%</span>
          </label>
          <div className="space-y-3 px-4 py-3.5">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-ink">{t('settingsExtra.soundCheck')}</p>
                <p className="text-xs text-muted">{t('settingsExtra.soundCheckDesc')}</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                data-sound="none"
                disabled={soundCheckChecking}
                onClick={() => void handleSoundCheck()}
                className="min-h-11 shrink-0 sm:min-h-0"
              >
                <Volume2 size={14} />
                <span>
                  {soundCheckChecking
                    ? t('settingsExtra.soundCheckChecking')
                    : t('settingsExtra.soundCheckButton')}
                </span>
              </Button>
            </div>
            {soundCheckResult && (
              <div
                role="status"
                className="space-y-1 rounded-[12px] border border-line bg-bg/60 px-3 py-2.5 text-xs leading-relaxed text-muted"
              >
                <p className={soundCheckResult.savedEnabled ? 'font-medium text-ink' : 'font-medium text-urgent-soft-ink'}>
                  {t('settingsExtra.soundCheckSaved', {
                    status: soundCheckResult.savedEnabled
                      ? t('settingsExtra.soundCheckOn')
                      : t('settingsExtra.soundCheckOff'),
                  })}
                </p>
                {!soundCheckResult.savedEnabled && (
                  <p className="text-urgent-soft-ink">{t('settingsExtra.soundCheckSavedOff')}</p>
                )}
                <p>{t('settingsExtra.soundCheckVolume', { percent: Math.round(soundCheckResult.volume * 100) })}</p>
                <p>
                  {t('settingsExtra.soundCheckAudio', {
                    state: t(AUDIO_STATE_KEYS[soundCheckResult.state]),
                  })}
                  {soundCheckResult.sampleRate
                    ? ` · ${t('settingsExtra.soundCheckSampleRate', { rate: Math.round(soundCheckResult.sampleRate) })}`
                    : ''}
                </p>
                <p className={soundCheckResult.played ? '' : 'font-medium text-urgent-soft-ink'}>
                  {t(
                    soundCheckResult.played
                      ? 'settingsExtra.soundCheckPlayed'
                      : 'settingsExtra.soundCheckFailed'
                  )}
                </p>
                <p className="pt-0.5">{t('settingsExtra.soundCheckSilentNote')}</p>
              </div>
            )}
          </div>
        </Card>
      </section>

      {/* Getting started */}
      <section className="space-y-2">
        <h2 className="px-1 text-[13px] font-semibold text-muted">
          {t('settings.gettingStarted')}
        </h2>
        <Card className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-ink">{t('settings.appTour')}</p>
            <p className="text-xs text-muted">
              {t('settings.appTourDesc')}
            </p>
          </div>
          <Button variant="secondary" size="sm" data-sound="none" onClick={onWatchTour}>
            <Play size={14} fill="currentColor" />
            {t('settings.watchAppTour')}
          </Button>
        </Card>
        <Card className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-ink">{t('settings.onboardingTour')}</p>
            <p className="text-xs text-muted">
              {t('settings.onboardingTourDesc')}
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={onShowOnboarding}>
            {t('settings.showOnboarding')}
          </Button>
        </Card>
        <Card className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-ink">{t('settings.pageHowTos')}</p>
            <p className="text-xs text-muted">
              {t('settings.pageHowTosDesc')}
            </p>
            {howTosReset && (
              <p className="mt-1 text-xs font-medium text-forest-soft-ink">
                {t('settings.allHowTosReset')}
              </p>
            )}
          </div>
          <Button variant="secondary" size="sm" onClick={handleResetHowTos}>
            {t('settings.resetAllHowTos')}
          </Button>
        </Card>
      </section>

      {/* Inventory */}
      <section className="space-y-2">
        <h2 className="px-1 text-[13px] font-semibold text-muted">
          {t('settings.inventory')}
        </h2>
        <Card className="divide-y divide-line overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-ink">{t('settings.groupByCategory')}</p>
              <p className="text-xs text-muted">
                {t('settings.groupByCategoryDesc')}
              </p>
            </div>
            <Switch
              checked={sortByCategory}
              onChange={toggleSortByCategory}
              label={t('settingsExtra.groupItemsByCategory')}
            />
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-bg/40">
            <p className="text-xs font-medium text-muted">
              {t('settings.categoriesShown', { active: activeCount, total: CATEGORIES.length })}
            </p>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                data-sound="tap"
                disabled={allEnabled}
                onClick={() => setAllCategoriesEnabled([...CATEGORIES], true)}
                className="inline-flex max-md:min-h-11 min-w-11 items-center justify-center px-1.5 font-medium text-navy hover:underline disabled:opacity-40 disabled:no-underline cursor-pointer disabled:cursor-default"
              >
                {t('settings.allOn')}
              </button>
              <span className="text-line-strong" aria-hidden="true">·</span>
              <button
                type="button"
                data-sound="tap"
                disabled={noneEnabled}
                onClick={() => setAllCategoriesEnabled([...CATEGORIES], false)}
                className="inline-flex max-md:min-h-11 min-w-11 items-center justify-center px-1.5 font-medium text-muted hover:text-ink hover:underline disabled:opacity-40 disabled:no-underline cursor-pointer disabled:cursor-default"
              >
                {t('settings.allOff')}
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
                    {getCategoryLabel(category)}
                  </span>
                  <span className="text-xs text-muted tabular-nums">{count}</span>
                </div>
                <Switch
                  checked={enabled}
                  onChange={() => toggleCategory(category)}
                  label={t('settingsExtra.showCategory', { category: getCategoryLabel(category) })}
                />
              </div>
            )
          })}
        </Card>
      </section>

      {/* Compact expiration color legend */}
      <section className="space-y-2">
        <h2 className="px-1 text-[13px] font-semibold text-muted">
          {t('settings.expirationColors')}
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
