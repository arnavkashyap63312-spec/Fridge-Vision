import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react'
import { listItems, updateItem } from '../api/client'
import type { FridgeItem, FridgeItemPayload } from '../api/types'
import EstimateHowToTour from '../components/EstimateHowTo'
import FoodIcon from '../components/FoodIcon'
import HowToHelpButton from '../components/HowToHelpButton'
import MobileSettingsButton from '../components/MobileSettingsButton'
import { Button, Card, inputClassName } from '../components/ui'
import { useSoundEffects } from '../context/useSoundEffects'
import { usePageHowTo } from '../hooks/usePageHowTo'
import {
  EXPIRATION_BUCKET_ORDER,
  EXPIRATION_BUCKETS,
  formatExpirationBadge,
  getExpirationBucket,
  sortItems,
  type ExpirationBucket,
} from '../utils/expiration'
import { formatInventoryDisplay } from '../utils/format'
import { ESTIMATE_HOWTO_STORAGE_KEY } from '../utils/howTo'
import EstimatePage from './EstimatePage'

export type ExpirationMode = 'all' | 'estimate'

interface Props {
  initialMode?: ExpirationMode
  onOpenSettings?: () => void
  onViewInventory?: () => void
}

function itemToPayload(
  item: FridgeItem,
  patch: Partial<FridgeItemPayload> = {},
): FridgeItemPayload {
  return {
    item_name: item.item_name,
    category: item.category,
    quantity: item.quantity,
    unit: item.unit,
    package_size_quantity: item.package_size_quantity ?? null,
    package_size_unit: item.package_size_unit ?? null,
    image_url: item.image_url,
    expiration_date: item.expiration_date,
    expiration_is_estimated: item.expiration_is_estimated,
    icon_key: item.icon_key,
    storage_location: item.storage_location,
    added_date: item.added_date,
    is_opened: item.is_opened,
    recalculate_estimate: false,
    ...patch,
  }
}

export default function ExpirationPage({ initialMode = 'all', onOpenSettings, onViewInventory }: Props) {
  const { playSound } = useSoundEffects()
  const { showHowTo, openHowTo, closeHowTo } = usePageHowTo(ESTIMATE_HOWTO_STORAGE_KEY)
  const { t } = useTranslation()

  const [mode, setMode] = useState<ExpirationMode>(initialMode)
  useEffect(() => {
    setMode(initialMode)
  }, [initialMode])

  const [items, setItems] = useState<FridgeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedBucket, setSelectedBucket] = useState<ExpirationBucket | null>(null)

  const [draftDates, setDraftDates] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const all = await listItems()
      setItems(all.filter((item) => !item.is_consumed))
    } catch (err) {
      setError((err as Error).message || t('expirationPage.loadErrorFallback'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const bucketCounts = useMemo(() => {
    const counts: Record<ExpirationBucket, number> = {
      expired: 0,
      soon: 0,
      mid: 0,
      fresh: 0,
      none: 0,
    }
    for (const item of items) {
      counts[getExpirationBucket(item)] += 1
    }
    return counts
  }, [items])

  const filteredItems = useMemo(() => {
    const base = selectedBucket
      ? items.filter((item) => getExpirationBucket(item) === selectedBucket)
      : items
    return sortItems(base, 'expiration')
  }, [items, selectedBucket])

  const undatedCount = bucketCounts.none

  const handleSaveDate = async (item: FridgeItem, nextDateRaw: string) => {
    const nextDate = nextDateRaw.trim() || null
    if (savingId) return
    setSavingId(item.id)
    setError(null)
    setSavedNotice(null)
    try {
      const updated = await updateItem(
        item.id,
        itemToPayload(item, {
          expiration_date: nextDate,
          // Manual edit clears the estimated flag so it's saved as a user date.
          expiration_is_estimated: false,
          recalculate_estimate: false,
        }),
      )
      setItems((prev) => prev.map((it) => (it.id === item.id ? updated : it)))
      setDraftDates((prev) => {
        const next = { ...prev }
        delete next[item.id]
        return next
      })
      setSavedNotice(
        updated.expiration_date
          ? t('expirationPage.updatedNotice', {
              name: updated.item_name,
              date: updated.expiration_date,
            })
          : t('expirationPage.clearedNotice', { name: updated.item_name }),
      )
      playSound('editSave')
    } catch (err) {
      setError(
        (err as Error).message ||
          t('expirationPage.updateErrorFallback', { name: item.item_name }),
      )
      playSound('error')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-semibold leading-none tracking-[-0.02em] text-navy sm:text-4xl">
            {t('expiration.title')}
          </h1>
          <p className="mt-1 text-xs text-muted sm:mt-1.5 sm:text-sm">
            {mode === 'all'
              ? t('expirationPage.subtitleAll')
              : t('expirationPage.subtitleEstimate')}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <HowToHelpButton
            onClick={openHowTo}
            label={t('expirationPage.replayGuide')}
            className="max-md:h-10 max-md:w-10"
          />
          <MobileSettingsButton onClick={onOpenSettings} />
        </div>
      </div>

      {/* Two-option switch styled like Scan */}
      <fieldset className="grid grid-cols-2 gap-1.5 rounded-[12px] border border-line bg-surface-subtle/60 p-1">
        <legend className="sr-only">{t('expirationPage.viewLegend')}</legend>
        {(
          [
            { id: 'all', label: t('expirationPage.allDates'), icon: CalendarClock },
            {
              id: 'estimate',
              label:
                undatedCount > 0
                  ? t('expirationPage.estimateDatesCount', { count: undatedCount })
                  : t('expirationPage.estimateDates'),
              icon: Sparkles,
            },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = mode === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id)
                if (id === 'all') void refresh()
              }}
              aria-pressed={active}
              className={[
                'flex max-md:min-h-10 items-center justify-center gap-2 rounded-[9px] px-3 py-2 text-center text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy sm:text-sm',
                active
                  ? 'bg-primary text-primary-ink shadow-[var(--shadow-card)]'
                  : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <Icon size={16} strokeWidth={1.85} className="shrink-0" />
              <span className="leading-tight">{label}</span>
            </button>
          )
        })}
      </fieldset>

      {mode === 'estimate' ? (
        <EstimatePage
          embedded
          onViewInventory={() => {
            setMode('all')
            void refresh()
          }}
        />
      ) : (
        <>
          {error && (
            <div className="animate-fade-in flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-urgent-border bg-urgent-soft px-4 py-3 text-sm text-urgent-soft-ink">
              <span className="flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </span>
              <Button size="sm" variant="secondary" onClick={() => void refresh()}>
                {t('common.retry')}
              </Button>
            </div>
          )}

          {savedNotice && (
            <div
              role="status"
              aria-live="polite"
              className="animate-fade-in flex items-center justify-between gap-3 rounded-[12px] border border-forest-border bg-forest-soft px-4 py-3 text-sm text-forest-soft-ink"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0" />
                <span>{savedNotice}</span>
              </span>
              <button
                type="button"
                onClick={() => setSavedNotice(null)}
                aria-label={t('expirationPage.dismissNotice')}
                className="cursor-pointer rounded-[8px] p-1 hover:bg-surface/60"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Same expiration filter chips as Inventory — single swipeable row on phones */}
          {!loading && items.length > 0 && (
            <div
              className="fv-scrollbar-none -mx-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-0 sm:pb-0"
              role="group"
              aria-label={t('inventory.filterByExpiration')}
            >
              {EXPIRATION_BUCKET_ORDER.map((bucket) => {
                const meta = EXPIRATION_BUCKETS[bucket]
                const active = selectedBucket === bucket
                const count = bucketCounts[bucket]
                return (
                  <button
                    key={bucket}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedBucket(active ? null : bucket)}
                    className={[
                      'inline-flex shrink-0 max-md:min-h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium transition-colors sm:gap-2 sm:px-3 sm:py-1.5',
                      active ? meta.chipActiveClass : meta.chipClass,
                    ].join(' ')}
                  >
                    <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} aria-hidden="true" />
                    <span>{meta.label}</span>
                    <span className="rounded-full bg-bg/80 px-1.5 py-0.5 text-[11px] font-semibold text-ink tabular-nums">
                      {count}
                    </span>
                  </button>
                )
              })}

              {selectedBucket && (
                <button
                  type="button"
                  onClick={() => setSelectedBucket(null)}
                  className="shrink-0 cursor-pointer px-2 py-1 text-xs font-medium text-navy hover:underline"
                >
                  {t('inventory.clear')}
                </button>
              )}
            </div>
          )}

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="skeleton h-20 rounded-[16px]" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <Card className="p-5 text-center sm:p-8">
              <p className="font-display text-xl font-semibold text-navy">
                {t('inventory.emptyFridge')}
              </p>
              <p className="mt-1 text-sm text-muted">
                {t('expirationPage.emptyDesc')}
              </p>
              {onViewInventory && (
                <Button variant="primary" className="mt-4" onClick={onViewInventory}>
                  {t('expirationPage.viewInventory')}
                </Button>
              )}
            </Card>
          ) : filteredItems.length === 0 ? (
            <Card className="p-5 text-center sm:p-8">
              <p className="text-sm font-medium text-ink">
                {t('expirationPage.noGroupItems')}
              </p>
              <Button
                size="sm"
                variant="secondary"
                className="mt-3"
                onClick={() => setSelectedBucket(null)}
              >
                {t('expirationPage.showAllDates')}
              </Button>
            </Card>
          ) : (
            <ul className="space-y-2.5">
              {filteredItems.map((item) => {
                const badge = formatExpirationBadge(item.expiration_date)
                const bucketMeta = EXPIRATION_BUCKETS[badge.bucket]
                const displayQty = formatInventoryDisplay(
                  item.quantity,
                  item.unit,
                  item.package_size_quantity,
                  item.package_size_unit,
                )
                const hasDraft = Object.prototype.hasOwnProperty.call(draftDates, item.id)
                const currentValue = hasDraft ? draftDates[item.id] : item.expiration_date ?? ''
                const isDirty = currentValue !== (item.expiration_date ?? '')
                const isSaving = savingId === item.id

                return (
                  <li key={item.id}>
                    <Card className="animate-fade-in p-3.5 sm:p-4">
                      <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
                        <FoodIcon
                          itemName={item.item_name}
                          category={item.category}
                          iconKey={item.icon_key}
                          size="md"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-semibold text-navy">
                              {item.item_name}
                            </p>
                            {item.expiration_date && item.expiration_is_estimated && (
                              <span className="inline-flex items-center rounded-full border border-primary-border bg-primary-soft px-2 py-0.5 text-[10px] font-medium leading-none text-primary-soft-ink">
                                {t('expirationPage.estimated')}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                            <span
                              className={[
                                'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-medium leading-none',
                                bucketMeta.badgeClass,
                              ].join(' ')}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${bucketMeta.dotClass}`}
                                aria-hidden="true"
                              />
                              <span>{badge.label}</span>
                            </span>
                            <span className="truncate">
                              {displayQty.primary}
                              {displayQty.secondary ? ` · ${displayQty.secondary}` : ''}
                            </span>
                          </div>
                        </div>

                        <div className="flex w-full items-center gap-2 sm:w-auto">
                          <input
                            type="date"
                            aria-label={t('expirationPage.dateAria', { name: item.item_name })}
                            value={currentValue}
                            onChange={(e) =>
                              setDraftDates((prev) => ({ ...prev, [item.id]: e.target.value }))
                            }
                            className={`${inputClassName} flex-1 py-1.5 text-xs sm:w-[152px] sm:flex-none max-md:min-h-11`}
                          />
                          {isDirty && (
                            <Button
                              size="sm"
                              variant="primary"
                              data-sound="none"
                              disabled={isSaving}
                              aria-label={
                                isSaving ? t('expirationPage.saving') : t('common.save')
                              }
                              onClick={() => void handleSaveDate(item, currentValue)}
                            >
                              {isSaving ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <>
                                  <Check size={14} />
                                  <span>{t('common.save')}</span>
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    </Card>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      {showHowTo && <EstimateHowToTour onClose={closeHowTo} />}
    </div>
  )
}
