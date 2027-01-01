import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  CalendarCheck,
  CalendarPlus,
  Check,
  CheckCircle2,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react'
import { aiErrorCopy, applyEstimates, listItems, previewEstimates } from '../api/client'
import type {
  EstimateApplyItem,
  EstimatePreviewResult,
  FridgeItem,
} from '../api/types'
import EstimateHowToTour from '../components/EstimateHowTo'
import FoodIcon from '../components/FoodIcon'
import HowToHelpButton from '../components/HowToHelpButton'
import { Button, Card, inputClassName } from '../components/ui'
import { useSoundEffects } from '../context/useSoundEffects'
import { usePageHowTo } from '../hooks/usePageHowTo'
import { todayIsoDate } from '../utils/expiration'
import { formatInventoryDisplay } from '../utils/format'
import { ESTIMATE_HOWTO_STORAGE_KEY } from '../utils/howTo'
import { getStorageLocationLabel } from '../utils/storage'

interface Props {
  onViewInventory?: () => void
  embedded?: boolean
}

interface DraftEstimate {
  expirationDate: string // '' means No date
  isEstimated: boolean
  foodkeeperId: number | null
  foodkeeperName: string | null
  foodkeeperMatchMethod: string | null
  storageNote: string | null
  noMatch: boolean
}

function draftFromPreview(result: EstimatePreviewResult): DraftEstimate {
  return {
    expirationDate: result.expiration_date ?? '',
    isEstimated: Boolean(result.expiration_date && result.expiration_is_estimated),
    foodkeeperId: result.foodkeeper_id,
    foodkeeperName: result.foodkeeper_name,
    foodkeeperMatchMethod: result.foodkeeper_match_method,
    storageNote: result.storage_note,
    noMatch: Boolean(result.no_match || !result.expiration_date),
  }
}

export default function EstimatePage({ onViewInventory, embedded = false }: Props) {
  const { playSound } = useSoundEffects()
  const { showHowTo, openHowTo, closeHowTo } = usePageHowTo(ESTIMATE_HOWTO_STORAGE_KEY)
  const { t } = useTranslation()

  const [items, setItems] = useState<FridgeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [addedDates, setAddedDates] = useState<Record<string, string>>({})
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkDate, setBulkDate] = useState<string>(todayIsoDate())

  const [drafts, setDrafts] = useState<Record<string, DraftEstimate>>({})
  const [estimating, setEstimating] = useState(false)
  const [estimateError, setEstimateError] = useState<string | null>(null)
  const estimateInFlightRef = useRef(false)
  const estimateCacheRef = useRef<{ key: string; results: EstimatePreviewResult[] } | null>(
    null,
  )

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const all = await listItems()
      // Only show active items that still have NO expiration date.
      const undated = all.filter((item) => !item.is_consumed && !item.expiration_date)
      setItems(undated)
      setAddedDates((prev) => {
        const today = todayIsoDate()
        const next: Record<string, string> = {}
        for (const item of undated) {
          // Default every empty "Bought / stored" box to today's local date,
          // including newly listed items, without saving anything until Save.
          const existing = prev[item.id]?.trim()
          const stored = item.added_date?.trim()
          next[item.id] = existing || stored || today
        }
        return next
      })
      setSelectedIds((prev) => prev.filter((id) => undated.some((i) => i.id === id)))
      setDrafts((prev) => {
        const next: Record<string, DraftEstimate> = {}
        for (const item of undated) {
          if (prev[item.id]) next[item.id] = prev[item.id]
        }
        return next
      })
    } catch (err) {
      setLoadError((err as Error).message || t('estimatePage.loadErrorFallback'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const allSelected = items.length > 0 && selectedIds.length === items.length
  const draftCount = Object.keys(drafts).length
  const savableIds = useMemo(
    () =>
      items
        .filter((item) => drafts[item.id])
        .map((i) => i.id),
    [items, drafts],
  )

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : items.map((item) => item.id))
  }

  const applyBulkDate = (dateValue: string) => {
    const clean = dateValue.trim()
    if (!clean || selectedIds.length === 0) return
    setAddedDates((prev) => {
      const next = { ...prev }
      for (const id of selectedIds) {
        next[id] = clean
      }
      return next
    })
    // Changing bought/stored date invalidates any prior preview for those items.
    setDrafts((prev) => {
      const next = { ...prev }
      for (const id of selectedIds) {
        delete next[id]
      }
      return next
    })
    setEstimateError(null)
    setSaveError(null)
    setSaveSuccess(null)
    playSound('tap')
  }

  const handleAddedDateChange = (itemId: string, value: string) => {
    setAddedDates((prev) => ({ ...prev, [itemId]: value }))
    setDrafts((prev) => {
      if (!prev[itemId]) return prev
      const next = { ...prev }
      delete next[itemId]
      return next
    })
    setEstimateError(null)
    setSaveError(null)
    setSaveSuccess(null)
  }

  const handleEstimate = async () => {
    const today = todayIsoDate()
    const resolvedDates: Record<string, string> = {}
    for (const item of items) {
      const val = (addedDates[item.id] ?? '').trim() || item.added_date?.trim() || today
      resolvedDates[item.id] = val
    }

    const targets = items.filter((item) => {
      if (selectedIds.length > 0) return selectedIds.includes(item.id)
      return true
    })

    if (targets.length === 0) {
      setEstimateError(t('estimatePage.needDateError'))
      playSound('error')
      return
    }

    if (estimateInFlightRef.current) return

    // Reuse a previous preview when the exact same request is already drafted,
    // so re-pressing Estimate (or a double tap) never re-calls the AI.
    const cacheKey = targets.map((item) => `${item.id}:${resolvedDates[item.id]}`).sort().join('|')
    const cached = estimateCacheRef.current
    if (cached && cached.key === cacheKey && targets.every((item) => drafts[item.id])) {
      return
    }

    estimateInFlightRef.current = true
    setEstimating(true)
    setEstimateError(null)
    setSaveError(null)
    setSaveSuccess(null)
    playSound('scan')

    try {
      const response = await previewEstimates(
        targets.map((item) => ({
          item_id: item.id,
          added_date: resolvedDates[item.id],
        })),
      )
      estimateCacheRef.current = { key: cacheKey, results: response.items }
      setDrafts((prev) => {
        const next = { ...prev }
        for (const result of response.items) {
          next[result.item_id] = draftFromPreview(result)
        }
        return next
      })
      playSound('scanDone')
    } catch (err) {
      setEstimateError(aiErrorCopy(err).message)
      playSound('error')
    } finally {
      estimateInFlightRef.current = false
      setEstimating(false)
    }
  }

  const handleDraftDateEdit = (itemId: string, nextDate: string) => {
    setDrafts((prev) => {
      const current = prev[itemId]
      if (!current) return prev
      return {
        ...prev,
        [itemId]: {
          ...current,
          expirationDate: nextDate,
          // Manual edit clears the estimated flag and FoodKeeper link.
          isEstimated: false,
          foodkeeperId: null,
          foodkeeperName: null,
          foodkeeperMatchMethod: null,
          noMatch: !nextDate,
        },
      }
    })
    setSaveError(null)
  }

  const handleClearDraftDate = (itemId: string) => {
    handleDraftDateEdit(itemId, '')
    playSound('tap')
  }

  const handleSave = async () => {
    if (savableIds.length === 0 || saving) return
    setSaving(true)
    setSaveError(null)
    setSaveSuccess(null)

    const payload: EstimateApplyItem[] = savableIds.map((id) => {
      const draft = drafts[id]
      const cleanAdded = (addedDates[id] ?? '').trim() || todayIsoDate()
      const cleanExp = draft.expirationDate.trim() || null
      if (cleanExp && draft.isEstimated && draft.foodkeeperId !== null) {
        return {
          item_id: id,
          added_date: cleanAdded,
          expiration_date: cleanExp,
          expiration_is_estimated: true,
          foodkeeper_id: draft.foodkeeperId,
          foodkeeper_name: draft.foodkeeperName,
          foodkeeper_match_method: draft.foodkeeperMatchMethod,
          storage_note: draft.storageNote,
        }
      }
      return {
        item_id: id,
        added_date: cleanAdded,
        expiration_date: cleanExp,
        expiration_is_estimated: false,
        storage_note: cleanExp ? null : draft.storageNote,
      }
    })

    try {
      const response = await applyEstimates(payload)
      setSaveSuccess(response.message)
      setDrafts({})
      estimateCacheRef.current = null
      setSelectedIds([])
      playSound('editSave')
      await refresh()
    } catch (err) {
      setSaveError((err as Error).message || t('estimatePage.saveErrorFallback'))
      playSound('error')
    } finally {
      setSaving(false)
    }
  }

  const targetCount = useMemo(() => {
    if (selectedIds.length > 0) return selectedIds.length
    return items.length
  }, [items, selectedIds])

  return (
    <div className={embedded ? 'space-y-4 sm:space-y-6' : 'mx-auto max-w-3xl space-y-4 sm:space-y-6'}>
      {!embedded && (
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-[26px] font-semibold leading-none tracking-[-0.02em] text-navy sm:text-4xl">
              {t('estimatePage.title')}
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              {t('estimatePage.subtitle')}
            </p>
          </div>
          <HowToHelpButton
            onClick={openHowTo}
            label={t('estimatePage.replayGuide')}
            className="mt-0.5"
          />
        </div>
      )}

      {loadError && (
        <div className="animate-fade-in flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-urgent-border bg-urgent-soft px-4 py-3 text-sm text-urgent-soft-ink">
          <span className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{loadError}</span>
          </span>
          <Button size="sm" variant="secondary" onClick={() => void refresh()}>
            {t('common.retry')}
          </Button>
        </div>
      )}

      {saveSuccess && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-in flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-forest-border bg-forest-soft px-4 py-3 text-sm text-forest-soft-ink"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={17} className="shrink-0" />
            <span>{saveSuccess}</span>
          </span>
          {onViewInventory && (
            <Button size="sm" variant="forest" onClick={onViewInventory}>
              {t('estimatePage.viewInventory')}
            </Button>
          )}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton h-20 rounded-[16px]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="animate-fade-in p-5 text-center sm:p-8">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border border-forest-border bg-forest-soft text-forest-soft-ink">
            <CalendarCheck size={22} />
          </span>
          <h2 className="mt-3 font-display text-xl font-semibold text-navy">
            {t('estimatePage.allCaughtUp')}
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            {t('estimatePage.allCaughtUpDesc')}
          </p>
          {onViewInventory && (
            <Button variant="primary" className="mt-4" onClick={onViewInventory}>
              {t('estimatePage.backToInventory')}
            </Button>
          )}
        </Card>
      ) : (
        <>
          {/* Bulk date toolbar */}
          <Card className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 rounded border-line-strong accent-[var(--primary)] cursor-pointer"
                />
                <span>
                  {selectedIds.length > 0
                    ? t('estimatePage.selectedCount', {
                        selected: selectedIds.length,
                        total: items.length,
                      })
                    : t('estimatePage.selectAll', { count: items.length })}
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  aria-label={t('estimatePage.bulkDateAria')}
                  value={bulkDate}
                  onChange={(e) => setBulkDate(e.target.value)}
                  className={`${inputClassName} w-[150px] py-1.5 text-xs`}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={selectedIds.length === 0}
                  onClick={() => {
                    const today = todayIsoDate()
                    setBulkDate(today)
                    applyBulkDate(today)
                  }}
                >
                  {t('estimatePage.today')}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={selectedIds.length === 0 || !bulkDate.trim()}
                  onClick={() => applyBulkDate(bulkDate)}
                >
                  {t('estimatePage.applyToSelected')}
                </Button>
              </div>
            </div>

            {estimateError && (
              <p
                role="alert"
                className="flex items-center gap-2 rounded-[10px] border border-urgent-border bg-urgent-soft px-3 py-2 text-xs text-urgent-soft-ink"
              >
                <AlertCircle size={14} className="shrink-0" />
                <span>{estimateError}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <p className="text-xs text-muted">
                {draftCount > 0
                  ? t('estimatePage.previewReady', {
                      count: draftCount,
                      suffix: draftCount === 1 ? '' : 's',
                    })
                  : t('estimatePage.setToToday')}
              </p>
              <Button
                variant="primary"
                size="sm"
                data-sound="none"
                disabled={estimating || items.length === 0}
                onClick={() => void handleEstimate()}
              >
                {estimating ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>{t('estimatePage.estimating')}</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={14} />
                    <span>
                      {targetCount > 0
                        ? t('estimatePage.estimateCount', { count: targetCount })
                        : t('estimatePage.estimate')}
                    </span>
                  </>
                )}
              </Button>
            </div>
          </Card>

          {/* Undated item list */}
          <ul className="space-y-3">
            {items.map((item) => {
              const checked = selectedIds.includes(item.id)
              const draft = drafts[item.id]
              const qtyDisplay = formatInventoryDisplay(
                item.quantity,
                item.unit,
                item.package_size_quantity,
                item.package_size_unit,
              )

              return (
                <li key={item.id}>
                  <Card
                    className={[
                      'animate-fade-in p-4 transition-colors',
                      checked ? 'border-primary-border bg-primary-soft/20' : '',
                    ].join(' ')}
                  >
                    <div className="flex flex-wrap items-start gap-3 sm:flex-nowrap sm:items-center">
                      <input
                        type="checkbox"
                        checked={checked}
                        aria-label={t('estimatePage.selectItem', { name: item.item_name })}
                        onChange={() => toggleSelect(item.id)}
                        className="mt-2 h-4 w-4 shrink-0 rounded border-line-strong accent-[var(--primary)] cursor-pointer sm:mt-0"
                      />

                      <FoodIcon
                        itemName={item.item_name}
                        category={item.category}
                        iconKey={item.icon_key}
                        size="md"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-navy">{item.item_name}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {qtyDisplay.primary}
                          {qtyDisplay.secondary ? ` · ${qtyDisplay.secondary}` : ''}
                          {' · '}
                          <span>{getStorageLocationLabel(item.storage_location)}</span>
                          {item.is_opened ? ` · ${t('estimatePage.opened')}` : ''}
                        </p>
                      </div>

                      <div className="flex w-full items-center gap-2 sm:w-auto">
                        <label className="min-w-0 flex-1 sm:w-[155px] sm:flex-none">
                          <span className="mb-1 block text-[10.5px] font-medium text-muted">
                            {t('estimatePage.boughtStored')}
                          </span>
                          <input
                            type="date"
                            aria-label={t('estimatePage.boughtStoredAria', {
                              name: item.item_name,
                            })}
                            className={`${inputClassName} py-1.5 text-xs`}
                            value={addedDates[item.id] ?? todayIsoDate()}
                            onChange={(e) => handleAddedDateChange(item.id, e.target.value)}
                          />
                        </label>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="mt-5 shrink-0"
                          onClick={() => handleAddedDateChange(item.id, todayIsoDate())}
                        >
                          {t('estimatePage.today')}
                        </Button>
                      </div>
                    </div>

                    {/* Previewed estimate section */}
                    {draft && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-line bg-surface-subtle/60 px-3.5 py-2.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {draft.expirationDate ? (
                              <span
                                className={[
                                  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium',
                                  draft.isEstimated
                                    ? 'border-forest-border bg-forest-soft text-forest-soft-ink'
                                    : 'border-primary-border bg-primary-soft text-primary-soft-ink',
                                ].join(' ')}
                              >
                                <CalendarPlus size={11} />
                                {draft.isEstimated
                                  ? t('estimatePage.estimated')
                                  : t('estimatePage.edited')}
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full border border-neutral-border bg-neutral-soft px-2 py-0.5 text-[10.5px] font-medium text-neutral-soft-ink">
                                {t('estimatePage.noDate')}
                              </span>
                            )}
                            {draft.foodkeeperName && (
                              <span className="truncate text-[11px] text-muted">
                                {draft.foodkeeperName}
                              </span>
                            )}
                          </div>
                          {draft.storageNote && (
                            <p className="mt-1 text-[11px] text-muted">{draft.storageNote}</p>
                          )}
                          {draft.noMatch && !draft.storageNote && (
                            <p className="mt-1 text-[11px] text-muted">
                              {t('estimatePage.noMatch')}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="date"
                            aria-label={t('estimatePage.draftDateAria', {
                              name: item.item_name,
                            })}
                            value={draft.expirationDate}
                            onChange={(e) => handleDraftDateEdit(item.id, e.target.value)}
                            className={`${inputClassName} w-[148px] py-1.5 text-xs`}
                          />
                          {draft.expirationDate && (
                            <button
                              type="button"
                              onClick={() => handleClearDraftDate(item.id)}
                              title={t('estimatePage.clearDateTitle')}
                              aria-label={t('estimatePage.clearDateAria', {
                                name: item.item_name,
                              })}
                              className="cursor-pointer rounded-[10px] p-1.5 text-muted transition-colors hover:bg-urgent-soft hover:text-urgent-soft-ink"
                            >
                              <X size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </Card>
                </li>
              )
            })}
          </ul>

          {/* Save bar */}
          {draftCount > 0 && (
            <Card className="animate-fade-in sticky bottom-24 z-20 p-4 shadow-[var(--shadow-float)] md:bottom-6">
              {saveError && (
                <p
                  role="alert"
                  className="mb-3 flex items-center gap-2 rounded-[10px] border border-urgent-border bg-urgent-soft px-3 py-2 text-xs text-urgent-soft-ink"
                >
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{saveError}</span>
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted">
                  {t('estimatePage.readyToSave', {
                    count: savableIds.length,
                    suffix: savableIds.length === 1 ? '' : 's',
                  })}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={saving}
                    onClick={() => {
                      setDrafts({})
                      estimateCacheRef.current = null
                    }}
                  >
                    {t('estimatePage.clearPreviews')}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    data-sound="none"
                    disabled={savableIds.length === 0 || saving}
                    onClick={() => void handleSave()}
                  >
                    {saving ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>{t('estimatePage.saving')}</span>
                      </>
                    ) : (
                      <>
                        <Check size={14} />
                        <span>{t('estimatePage.saveCount', { count: savableIds.length })}</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </>
      )}

      {!embedded && showHowTo && <EstimateHowToTour onClose={closeHowTo} />}
    </div>
  )
}
