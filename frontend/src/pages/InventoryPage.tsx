import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  ArrowUpDown,
  CalendarClock,
  CalendarPlus,
  ChevronDown,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
import CheckThisCard from '../components/CheckThisCard'
import ConfirmDialog from '../components/ConfirmDialog'
import ItemCard from '../components/ItemCard'
import HowToHelpButton from '../components/HowToHelpButton'
import InventoryHowToTour from '../components/InventoryHowTo'
import MobileSettingsButton from '../components/MobileSettingsButton'
import { Badge, Button, inputClassName, selectClassName } from '../components/ui'
import { useSoundEffects } from '../context/useSoundEffects'
import { useInventory } from '../hooks/useInventory'
import { useFlipLayout } from '../hooks/useFlipLayout'
import { usePageHowTo } from '../hooks/usePageHowTo'
import { useSettings } from '../context/useSettings'
import { INVENTORY_HOWTO_STORAGE_KEY } from '../utils/howTo'
import {
  CATEGORIES,
  type ConsumeUndoSnapshot,
  type FridgeItem,
  type FridgeItemPayload,
  type SpoilageAction,
  type SpoilageUndoSnapshot,
} from '../api/types'
import { getCategoryIconComponent, getCategoryLabel, normalizeCategory } from '../utils/categories'
import {
  EXPIRATION_BUCKET_ORDER,
  EXPIRATION_BUCKETS,
  getExpirationBucket,
  sortItems,
  type ExpirationBucket,
  type SortOption,
} from '../utils/expiration'

interface Props {
  onOpenSettings?: () => void
  onNavigateToAdd?: () => void
  onNavigateToEstimate?: () => void
}

const SORT_LABEL_KEYS: Record<SortOption, string> = {
  expiration: 'inventory.sortExpiration',
  name: 'inventory.sortName',
  category: 'inventory.sortCategory',
  date_added: 'inventory.sortDateAdded',
}

interface ActionNotice {
  message: string
  undo?: { itemId: string; snapshot: SpoilageUndoSnapshot | ConsumeUndoSnapshot }[]
}

export default function InventoryPage({ onOpenSettings, onNavigateToAdd, onNavigateToEstimate }: Props) {
  const {
    items,
    loading,
    error,
    update,
    consume,
    applySpoilageAction,
    undoSpoilageAction,
    removeItem,
    undoRemoveItem,
  } = useInventory()
  const { sortByCategory, isCategoryActive, setAllCategoriesEnabled } = useSettings()
  const { showHowTo, openHowTo, closeHowTo } = usePageHowTo(INVENTORY_HOWTO_STORAGE_KEY)
  const { playSound } = useSoundEffects()
  const { t } = useTranslation()

  const [selectedBucket, setSelectedBucket] = useState<ExpirationBucket | null>(null)
  const [checkOpen, setCheckOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('expiration')
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({})
  const [busyCheckId, setBusyCheckId] = useState<string | null>(null)
  const [busyCheckAction, setBusyCheckAction] = useState<SpoilageAction | null>(null)
  const [actionNotice, setActionNotice] = useState<ActionNotice | null>(null)
  const [undoBusy, setUndoBusy] = useState(false)
  const [zeroPromptDismissed, setZeroPromptDismissed] = useState<string | null>(null)
  const [removingZero, setRemovingZero] = useState(false)

  // Always normalize to allowed categories so invalid strings never leak into UI.
  const normalizedItems = useMemo(
    () => items.map((item) => ({ ...item, category: normalizeCategory(item.category) })),
    [items]
  )

  const bucketCounts = useMemo(() => {
    const counts: Record<ExpirationBucket, number> = {
      expired: 0,
      soon: 0,
      mid: 0,
      fresh: 0,
      none: 0,
    }
    for (const item of normalizedItems) {
      counts[getExpirationBucket(item)] += 1
    }
    return counts
  }, [normalizedItems])

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = normalizedItems.filter((item) => {
      if (!isCategoryActive(item.category)) return false
      if (selectedBucket && getExpirationBucket(item) !== selectedBucket) return false
      if (q) {
        const hit =
          item.item_name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.unit.toLowerCase().includes(q)
        if (!hit) return false
      }
      return true
    })
    return sortItems(filtered, sortBy)
  }, [normalizedItems, isCategoryActive, selectedBucket, searchQuery, sortBy])

  const activeItems = useMemo(
    () => normalizedItems.filter((item) => isCategoryActive(item.category)),
    [normalizedItems, isCategoryActive]
  )

  const checkItems = useMemo(
    () => normalizedItems.filter((item) => item.needs_check),
    [normalizedItems]
  )

  const highRiskCheckCount = useMemo(
    () => checkItems.filter((item) => item.is_high_risk).length,
    [checkItems]
  )

  const undatedCount = useMemo(
    () => normalizedItems.filter((item) => !item.expiration_date).length,
    [normalizedItems]
  )

  // Used-up items: zero/negative quantities can only be legacy rows now —
  // the backend blocks saving empty items. Always ask before removing them.
  const zeroQuantityItems = useMemo(
    () => normalizedItems.filter((item) => !(item.quantity > 0)),
    [normalizedItems]
  )
  const zeroPromptKey = zeroQuantityItems.map((item) => item.id).join(',')
  const showZeroPrompt =
    !loading &&
    zeroQuantityItems.length > 0 &&
    zeroPromptDismissed !== zeroPromptKey &&
    !(actionNotice?.undo ?? []).some((entry) =>
      zeroQuantityItems.some((item) => item.id === entry.itemId),
    )

  const handleConfirmZeroRemoval = async () => {
    if (removingZero) return
    setRemovingZero(true)
    const undoEntries: { itemId: string; snapshot: ConsumeUndoSnapshot }[] = []
    let removed = 0
    try {
      for (const item of zeroQuantityItems) {
        try {
          const result = await removeItem(item.id)
          undoEntries.push({ itemId: item.id, snapshot: result.undo })
          removed += 1
        } catch {
          // Keep going; a failed removal stays in the list for the next prompt.
        }
      }
      setActionNotice({
        message:
          removed > 0
            ? t('inventoryPage.removedUsedUpItems', {
                count: removed,
                suffix: removed === 1 ? '' : 's',
              })
            : t('inventoryPage.removeUsedUpError'),
        undo: undoEntries.length ? undoEntries : undefined,
      })
      playSound(removed > 0 ? 'delete' : 'error')
    } finally {
      setRemovingZero(false)
      setZeroPromptDismissed(zeroPromptKey)
    }
  }

  const useFirstItems = useMemo(() => {
    // Never suggest expired food: those items belong in "Check this" only.
    const dated = activeItems.filter((item) => {
      const bucket = getExpirationBucket(item)
      return bucket !== 'none' && bucket !== 'expired'
    })
    return sortItems(dated, 'expiration').slice(0, 5)
  }, [activeItems])

  const groupedByCategory = useMemo(() => {
    const groups: { category: string; items: typeof filteredItems }[] = []
    for (const cat of CATEGORIES) {
      const catItems = filteredItems.filter((item) => item.category === cat)
      if (catItems.length > 0) {
        groups.push({ category: cat, items: catItems })
      }
    }
    return groups
  }, [filteredItems])

  const layoutRevision = loading
    ? ''
    : `${selectedBucket ?? 'all'}:${sortBy}:${filteredItems.map((item) => item.id).join(',')}`
  const inventoryLayoutRef = useFlipLayout<HTMLDivElement>(layoutRevision)

  const toggleCategoryCollapse = (cat: string) => {
    setCollapsedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }))
  }

  const handleConsume = async (id: string, amount?: number) => {
    await consume(id, amount)
  }

  const handleUpdate = async (id: string, payload: FridgeItemPayload) => {
    await update(id, payload)
  }

  const handleSpoilageAction = async (item: FridgeItem, action: SpoilageAction) => {
    if (busyCheckId) return
    setBusyCheckId(item.id)
    setBusyCheckAction(action)
    try {
      const result = await applySpoilageAction(item.id, action)
      setActionNotice({
        message: result.message,
        undo: [{ itemId: item.id, snapshot: result.undo }],
      })
      playSound(action === 'throw_out' ? 'delete' : 'editSave')
    } catch {
      playSound('error')
    } finally {
      setBusyCheckId(null)
      setBusyCheckAction(null)
    }
  }

  const handleUndoSpoilage = async () => {
    if (!actionNotice?.undo || undoBusy) return
    setUndoBusy(true)
    try {
      const remaining: { itemId: string; snapshot: SpoilageUndoSnapshot | ConsumeUndoSnapshot }[] = []
      for (const entry of actionNotice.undo) {
        try {
          if ('check_snoozed_date_before' in entry.snapshot) {
            await undoSpoilageAction(
              entry.itemId,
              entry.snapshot as SpoilageUndoSnapshot,
            )
          } else {
            await undoRemoveItem(entry.itemId, entry.snapshot as ConsumeUndoSnapshot)
          }
        } catch {
          remaining.push(entry)
        }
      }
      setActionNotice({
        message: remaining.length
          ? t('inventory.restoredPartial')
          : t('inventory.restored'),
        undo: remaining.length ? remaining : undefined,
      })
      playSound('editSave')
    } catch {
      playSound('error')
    } finally {
      setUndoBusy(false)
    }
  }

  const hasFilters = Boolean(selectedBucket || searchQuery.trim())

  return (
    <div ref={inventoryLayoutRef} className="space-y-3 sm:space-y-7">
      {/* Page header */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-[26px] font-semibold leading-none tracking-[-0.02em] text-navy sm:text-4xl">
              {t('inventory.title')}
            </h1>
            <p className="mt-1 text-xs text-muted sm:mt-2.5 sm:text-base">
              {loading ? (
                t('inventory.loadingKitchenItems')
              ) : (
                <span className="font-display text-sm font-semibold text-ink tabular-nums sm:text-lg">
                  {t('inventory.itemsInFridge', {
                    count: normalizedItems.length,
                    suffix: normalizedItems.length === 1 ? '' : 's',
                  })}
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-1.5 md:hidden">
            <HowToHelpButton
              onClick={openHowTo}
              label={t('inventoryPage.replayGuide')}
              className="h-10 w-10"
            />
            <MobileSettingsButton onClick={onOpenSettings} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onNavigateToEstimate && (
            <Button
              variant="secondary"
              size="sm"
              className="min-h-10 px-3 sm:min-h-0 sm:px-4 sm:py-2.5 sm:text-sm"
              onClick={onNavigateToEstimate}
            >
              <CalendarClock size={15} strokeWidth={1.9} />
              <span>{t('inventory.estimateDates')}</span>
              {!loading && undatedCount > 0 && (
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary-soft px-1.5 py-0.5 text-[11px] font-semibold leading-none text-primary-soft-ink tabular-nums">
                  {undatedCount}
                </span>
              )}
            </Button>
          )}
          {onNavigateToAdd && (
            <Button
              variant="primary"
              size="sm"
              className="min-h-10 px-3.5 sm:min-h-0 sm:px-4 sm:py-2.5 sm:text-sm"
              onClick={onNavigateToAdd}
            >
              <Plus size={15} strokeWidth={2} />
              <span>{t('inventory.addItem')}</span>
            </Button>
          )}
          <span className="hidden md:inline-flex">
            <HowToHelpButton
              onClick={openHowTo}
              label={t('inventoryPage.replayGuide')}
            />
          </span>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 rounded-[12px] border border-urgent-border bg-urgent-soft px-4 py-3.5 text-sm text-urgent-soft-ink shadow-[var(--shadow-card)]">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {actionNotice && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-in flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-primary-border bg-primary-soft px-4 py-3.5 text-sm text-primary-soft-ink shadow-[var(--shadow-card)]"
        >
          <div className="flex min-w-0 items-center gap-2">
            <RotateCcw size={16} className="shrink-0" />
            <span>{actionNotice.message}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {actionNotice.undo && (
              <Button
                variant="secondary"
                size="sm"
                data-sound="none"
                disabled={undoBusy}
                onClick={handleUndoSpoilage}
              >
                {undoBusy ? t('common.undoing') : t('common.undo')}
              </Button>
            )}
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              aria-label={t('inventoryPage.dismissNotice')}
              className="rounded-[10px] p-1.5 text-primary-soft-ink/75 hover:bg-surface/60 hover:text-ink cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Check this: compact collapsed summary; warnings and actions stay inside */}
      {!loading && checkItems.length > 0 && (
        <section aria-labelledby="check-this-heading">
          <h2 id="check-this-heading" className="m-0">
            <button
              type="button"
              aria-expanded={checkOpen}
              aria-controls="check-this-panel"
              onClick={() => setCheckOpen((open) => !open)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[16px] border border-urgent-border bg-urgent-soft/45 px-4 py-3.5 text-left shadow-[var(--shadow-card)] transition-colors hover:bg-urgent-soft/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
            >
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1.5">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-urgent-border bg-urgent-soft text-urgent-soft-ink">
                  <AlertCircle size={15} strokeWidth={2} />
                </span>
                <span className="font-display text-base font-semibold tracking-[-0.01em] text-navy sm:text-lg">
                  {t('inventory.checkThis')}
                </span>
                <Badge className="border-urgent-border bg-surface text-urgent-soft-ink">
                  {t('inventory.pastDate', {
                    count: checkItems.length,
                    suffix: checkItems.length === 1 ? '' : 's',
                  })}
                </Badge>
                {highRiskCheckCount > 0 && (
                  <Badge className="border-urgent-border bg-urgent-soft font-semibold text-urgent-soft-ink">
                    {t('inventory.highRiskCount', { count: highRiskCheckCount })}
                  </Badge>
                )}
              </span>
              <ChevronDown
                size={17}
                aria-hidden="true"
                className={`shrink-0 text-urgent-soft-ink transition-transform duration-200 ${checkOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </h2>
          {checkOpen && (
            <div id="check-this-panel" className="mt-3 grid gap-3 lg:grid-cols-2">
              {checkItems.map((item) => (
                <CheckThisCard
                  key={`${item.id}-${item.updated_at}`}
                  item={item}
                  busyAction={busyCheckId === item.id ? busyCheckAction : null}
                  onAction={handleSpoilageAction}
                  onUpdate={handleUpdate}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Use these first (never includes expired food) */}
      {!loading &&
        activeItems.length > 0 &&
        (useFirstItems.length > 0 || checkItems.length < activeItems.length) && (
        <section aria-labelledby="use-first-heading" className="space-y-2.5 sm:space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2
              id="use-first-heading"
              className="font-display text-lg font-semibold tracking-[-0.01em] text-navy sm:text-2xl"
            >
              {t('inventory.useTheseFirst')}
            </h2>
            <p className="text-xs text-muted">{t('inventory.closestToExpiring')}</p>
          </div>

          {useFirstItems.length > 0 ? (
            <div className="-mx-1 overflow-x-auto px-1 pb-1">
              <ul className="flex w-max gap-2.5">
                {useFirstItems.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    variant="strip"
                    onUpdate={handleUpdate}
                    onConsume={handleConsume}
                  />
                ))}
              </ul>
            </div>
          ) : (
            <div className="flex flex-col gap-3 rounded-[16px] border border-dashed border-line-strong bg-surface/60 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-soft-ink">
                  <CalendarPlus size={17} strokeWidth={1.9} />
                </span>
                <div>
                  <p className="text-sm font-medium text-ink">
                    {checkItems.length > 0
                      ? t('inventory.noUpcomingExpirations')
                      : t('inventory.noExpiryDatesYet')}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {checkItems.length > 0
                      ? t('inventory.expiredListedAbove')
                      : t('inventory.tapToAddDate')}
                  </p>
                </div>
              </div>
              {onNavigateToAdd && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="self-start sm:self-center"
                  onClick={onNavigateToAdd}
                >
                  <Plus size={14} />
                  <span>{t('inventory.addItem')}</span>
                </Button>
              )}
            </div>
          )}
        </section>
      )}

      {/* Compact expiration filter chips — single swipeable row on phones */}
      {!loading && normalizedItems.length > 0 && (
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
              className="inline-flex shrink-0 max-md:min-h-10 cursor-pointer items-center px-2 py-1 text-xs font-medium text-navy hover:underline"
            >
              {t('inventory.clear')}
            </button>
          )}
        </div>
      )}

      {/* Search & sort toolbar — compact single row on phones */}
      {!loading && normalizedItems.length > 0 && (
        <div className="flex flex-row items-center gap-2 sm:gap-2.5">
          <div className="relative min-w-0 flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted sm:left-3.5"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('inventory.searchPlaceholder')}
              aria-label={t('inventory.searchInventory')}
              className={`${inputClassName} max-md:min-h-10 max-md:py-2 pl-9 pr-8 sm:pl-10 sm:pr-9`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t('inventory.clearSearch')}
                className="absolute right-0.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted hover:text-ink"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:w-48 sm:gap-2">
            <ArrowUpDown size={15} className="hidden shrink-0 text-muted sm:block" aria-hidden="true" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label={t('inventoryPage.sortItemsBy')}
              className={`${selectClassName} max-md:min-h-10 max-md:w-[7.5rem] max-md:px-2.5 max-md:py-2 max-md:text-xs`}
            >
              {(Object.keys(SORT_LABEL_KEYS) as SortOption[]).map((key) => (
                <option key={key} value={key}>
                  {t('inventory.sortBy', { label: t(SORT_LABEL_KEYS[key]) })}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="skeleton h-36 rounded-[16px]" />
          ))}
        </div>
      ) : normalizedItems.length === 0 ? (
        <div className="fv-fridge-shelf px-4 py-8 text-center sm:px-6 sm:py-12">
          <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-navy sm:text-2xl">
            {t('inventory.emptyFridge')}
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
            {t('inventory.emptyFridgeDesc')}
          </p>
          {onNavigateToAdd && (
            <Button variant="primary" className="mt-5" onClick={onNavigateToAdd}>
              <Plus size={16} />
              <span>{t('inventory.addFirstItem')}</span>
            </Button>
          )}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="fv-fridge-shelf px-4 py-8 text-center sm:px-6 sm:py-10">
          <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-navy sm:text-xl">
            {t('inventory.noItemsMatch')}
          </h2>
          <p className="mt-2 text-sm text-muted">
            {t('inventory.noItemsMatchDesc')}
          </p>
          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => {
              setSelectedBucket(null)
              setSearchQuery('')
              setAllCategoriesEnabled([...CATEGORIES], true)
            }}
          >
            {t('inventory.resetFilters')}
          </Button>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-7">
          {hasFilters && (
            <p className="text-xs text-muted">
              {t('inventory.showingOf', {
                shown: filteredItems.length,
                total: normalizedItems.length,
                suffix: normalizedItems.length === 1 ? '' : 's',
              })}
            </p>
          )}

          {sortByCategory ? (
            groupedByCategory.map(({ category, items: catItems }) => {
              const isCollapsed = Boolean(collapsedCategories[category])
              const CatIcon = getCategoryIconComponent(category)
              const shelfId = `shelf-${category.toLowerCase()}`
              return (
                <section key={category} className="fv-fridge-shelf">
                  <div className="px-3.5 sm:px-4">
                    <button
                      type="button"
                      onClick={() => toggleCategoryCollapse(category)}
                      aria-expanded={!isCollapsed}
                      aria-controls={shelfId}
                      className="fv-category-header flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy sm:px-3.5 sm:py-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <CatIcon size={18} strokeWidth={1.8} className="shrink-0 text-primary-soft-ink" />
                        <h2 className="truncate font-display text-lg font-semibold tracking-[-0.01em] text-navy sm:text-2xl">
                          {getCategoryLabel(category)}
                        </h2>
                        <span className="font-display text-sm font-semibold text-muted tabular-nums">
                          {catItems.length}
                        </span>
                      </div>
                      <ChevronDown
                        size={18}
                        className={`shrink-0 text-muted transition-transform duration-300 ease-out ${
                          isCollapsed ? '-rotate-90' : 'rotate-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div
                    id={shelfId}
                    aria-hidden={isCollapsed}
                    inert={isCollapsed}
                    data-open={isCollapsed ? 'false' : 'true'}
                    className="fv-collapse-panel"
                  >
                    <div className="fv-collapse-inner min-h-0 overflow-hidden">
                      <div className="fv-collapse-content px-3.5 pb-4 pt-2 sm:px-4 sm:pb-6 sm:pt-2.5">
                        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                          {catItems.map((item) => (
                            <ItemCard
                              key={item.id}
                              item={item}
                              onUpdate={handleUpdate}
                              onConsume={handleConsume}
                            />
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </section>
              )
            })
          ) : (
            <section
              className="fv-fridge-shelf px-3.5 pb-5 pt-3 sm:px-4 sm:pb-8 sm:pt-4"
              aria-label={t('inventoryPage.allItems')}
            >
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {filteredItems.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    onUpdate={handleUpdate}
                    onConsume={handleConsume}
                  />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
      {showZeroPrompt && (
        <ConfirmDialog
          isOpen
          title={t('inventory.removeUsedUpTitle')}
          description={t('inventory.removeUsedUpDesc', {
            count: zeroQuantityItems.length,
            suffix: zeroQuantityItems.length === 1 ? '' : 's',
            verb:
              zeroQuantityItems.length === 1
                ? t('inventoryPage.verbHas')
                : t('inventoryPage.verbHave'),
            names: zeroQuantityItems.map((item) => item.item_name).join(', '),
            pronoun:
              zeroQuantityItems.length === 1
                ? t('inventoryPage.pronounIt')
                : t('inventoryPage.pronounThem'),
          })}
          busy={removingZero}
          confirmLabel={t('inventory.remove')}
          onConfirm={handleConfirmZeroRemoval}
          onCancel={() => setZeroPromptDismissed(zeroPromptKey)}
        />
      )}
      {showHowTo && <InventoryHowToTour onClose={closeHowTo} />}
    </div>
  )
}
