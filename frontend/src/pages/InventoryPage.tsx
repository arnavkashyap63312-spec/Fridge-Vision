import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowUpDown,
  CalendarPlus,
  ChevronDown,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
import CheckThisCard from '../components/CheckThisCard'
import FoodIcon from '../components/FoodIcon'
import ItemCard from '../components/ItemCard'
import HowToHelpButton from '../components/HowToHelpButton'
import InventoryHowToTour from '../components/InventoryHowTo'
import { Button, Card, inputClassName, selectClassName } from '../components/ui'
import { useSoundEffects } from '../context/useSoundEffects'
import { useInventory } from '../hooks/useInventory'
import { useFlipLayout } from '../hooks/useFlipLayout'
import { usePageHowTo } from '../hooks/usePageHowTo'
import { useSettings } from '../context/useSettings'
import { INVENTORY_HOWTO_STORAGE_KEY } from '../utils/howTo'
import {
  CATEGORIES,
  type FridgeItem,
  type FridgeItemPayload,
  type SpoilageAction,
  type SpoilageUndoSnapshot,
} from '../api/types'
import { getCategoryIconComponent, normalizeCategory } from '../utils/categories'
import {
  EXPIRATION_BUCKET_ORDER,
  EXPIRATION_BUCKETS,
  getExpirationBucket,
  sortItems,
  type ExpirationBucket,
  type SortOption,
} from '../utils/expiration'

interface Props {
  onNavigateToAdd?: () => void
}

const SORT_LABELS: Record<SortOption, string> = {
  expiration: 'Expiration',
  name: 'Name',
  category: 'Category',
  date_added: 'Date added',
}

function itemToPayload(
  item: FridgeItem,
  patch: Partial<FridgeItemPayload> = {}
): FridgeItemPayload {
  return {
    item_name: item.item_name,
    category: item.category,
    quantity: item.quantity,
    unit: item.unit,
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

interface ActionNotice {
  message: string
  undo?: { itemId: string; snapshot: SpoilageUndoSnapshot }
}

function AddedDatePrompt({
  items,
  onSave,
}: {
  items: FridgeItem[]
  onSave: (item: FridgeItem, addedDate: string) => Promise<void>
}) {
  const [dates, setDates] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState<string | null>(null)

  const handleSave = async (item: FridgeItem) => {
    const value = dates[item.id]?.trim()
    if (!value || savingId) return
    setSavingId(item.id)
    try {
      await onSave(item, value)
    } catch {
      // The inventory error banner surfaces the failure.
    } finally {
      setSavingId(null)
    }
  }

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-soft-ink">
          <CalendarPlus size={19} strokeWidth={1.9} />
        </span>
        <div>
          <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-navy">
            Add bought or stored dates
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Some older items don’t have a bought/stored date yet. Adding it lets USDA
            FoodKeeper estimate a missing expiration date without overwriting any date you
            already entered.
          </p>
        </div>
      </div>

      <ul className="mt-4 grid max-h-80 grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center gap-2.5 rounded-[12px] border border-line bg-bg/40 p-2.5 sm:flex-nowrap"
          >
            <FoodIcon
              itemName={item.item_name}
              category={item.category}
              iconKey={item.icon_key}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{item.item_name}</p>
              <p className="text-[11px] text-muted">
                {item.expiration_date
                  ? `Current date ${item.expiration_date}`
                  : 'No expiration date yet'}
              </p>
            </div>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <div className="w-[145px] shrink-0">
                <input
                  type="date"
                  aria-label={`Bought or stored date for ${item.item_name}`}
                  className={`${inputClassName} px-2.5 py-1.5 text-xs`}
                  value={dates[item.id] ?? ''}
                  onChange={(e) =>
                    setDates((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                />
              </div>
              <Button
                variant="secondary"
                size="sm"
                data-sound="editSave"
                disabled={!dates[item.id]?.trim() || savingId === item.id}
                onClick={() => handleSave(item)}
              >
                {savingId === item.id ? 'Saving…' : 'Save date'}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default function InventoryPage({ onNavigateToAdd }: Props) {
  const {
    items,
    loading,
    error,
    update,
    consume,
    applySpoilageAction,
    undoSpoilageAction,
  } = useInventory()
  const { sortByCategory, isCategoryActive, setAllCategoriesEnabled } = useSettings()
  const { showHowTo, openHowTo, closeHowTo } = usePageHowTo(INVENTORY_HOWTO_STORAGE_KEY)
  const { playSound } = useSoundEffects()

  const [selectedBucket, setSelectedBucket] = useState<ExpirationBucket | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('expiration')
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({})
  const [busyCheckId, setBusyCheckId] = useState<string | null>(null)
  const [busyCheckAction, setBusyCheckAction] = useState<SpoilageAction | null>(null)
  const [actionNotice, setActionNotice] = useState<ActionNotice | null>(null)
  const [undoBusy, setUndoBusy] = useState(false)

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

  const undatedItems = useMemo(
    () => normalizedItems.filter((item) => !item.added_date),
    [normalizedItems]
  )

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

  const layoutRevision = `${loading}:${useFirstItems.map((item) => item.id).join(',')}:${filteredItems.map((item) => item.id).join(',')}:${Object.entries(collapsedCategories).map(([key, value]) => `${key}=${value}`).join(',')}`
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

  const handleAddedDateSave = async (item: FridgeItem, addedDate: string) => {
    await update(item.id, itemToPayload(item, { added_date: addedDate }))
  }

  const handleSpoilageAction = async (item: FridgeItem, action: SpoilageAction) => {
    if (busyCheckId) return
    setBusyCheckId(item.id)
    setBusyCheckAction(action)
    try {
      const result = await applySpoilageAction(item.id, action)
      setActionNotice({
        message: result.message,
        undo: { itemId: item.id, snapshot: result.undo },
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
      const result = await undoSpoilageAction(
        actionNotice.undo.itemId,
        actionNotice.undo.snapshot
      )
      setActionNotice({ message: result.message })
      playSound('editSave')
    } catch {
      playSound('error')
    } finally {
      setUndoBusy(false)
    }
  }

  const hasFilters = Boolean(selectedBucket || searchQuery.trim())

  return (
    <div ref={inventoryLayoutRef} className="space-y-7">
      {/* Page header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold leading-none tracking-[-0.02em] text-navy sm:text-4xl">
            Inventory
          </h1>
          <p className="mt-2.5 text-base text-muted">
            {loading ? (
              'Loading your kitchen items…'
            ) : (
              <>
                <span className="font-display text-lg font-semibold text-ink tabular-nums">
                  {normalizedItems.length}
                </span>{' '}
                item{normalizedItems.length === 1 ? '' : 's'} inside your fridge
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onNavigateToAdd && (
            <Button variant="primary" onClick={onNavigateToAdd}>
              <Plus size={16} strokeWidth={2} />
              <span>Add item</span>
            </Button>
          )}
          <HowToHelpButton
            onClick={openHowTo}
            label="Replay inventory how-to guide"
          />
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 rounded-[12px] border border-urgent-border bg-urgent-soft px-4 py-3 text-sm text-urgent-soft-ink">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {actionNotice && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-in flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-primary-border bg-primary-soft px-4 py-3 text-sm text-primary-soft-ink"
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
                {undoBusy ? 'Undoing…' : 'Undo'}
              </Button>
            )}
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              aria-label="Dismiss action notice"
              className="rounded-[10px] p-1.5 text-primary-soft-ink/75 hover:bg-surface/60 hover:text-ink cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Check this: spoilage risk cards (never delete automatically) */}
      {!loading && checkItems.length > 0 && (
        <section aria-labelledby="check-this-heading" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2
              id="check-this-heading"
              className="font-display text-xl font-semibold tracking-[-0.01em] text-navy sm:text-2xl"
            >
              Check this
            </h2>
            <p className="text-xs text-muted">
              {checkItems.length} item{checkItems.length === 1 ? '' : 's'} past date
            </p>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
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
        </section>
      )}

      {!loading && undatedItems.length > 0 && (
        <AddedDatePrompt items={undatedItems} onSave={handleAddedDateSave} />
      )}

      {/* Use these first (never includes expired food) */}
      {!loading &&
        activeItems.length > 0 &&
        (useFirstItems.length > 0 || checkItems.length < activeItems.length) && (
        <section aria-labelledby="use-first-heading" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2
              id="use-first-heading"
              className="font-display text-xl font-semibold tracking-[-0.01em] text-navy sm:text-2xl"
            >
              Use these first
            </h2>
            <p className="text-xs text-muted">Closest to expiring</p>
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
                    {checkItems.length > 0 ? 'No upcoming expirations' : 'No expiry dates yet'}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {checkItems.length > 0
                      ? 'Expired items are listed under Check this above. Add dates to undated items to see what to use next.'
                      : 'Tap any item to add a date, and the food closest to expiring will show up here.'}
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
                  <span>Add item</span>
                </Button>
              )}
            </div>
          )}
        </section>
      )}

      {/* Compact expiration filter chips */}
      {!loading && normalizedItems.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter by expiration"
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
                  'inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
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
              className="cursor-pointer px-2 py-1.5 text-xs font-medium text-navy hover:underline"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* Search & sort toolbar */}
      {!loading && normalizedItems.length > 0 && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items, categories, or units…"
              aria-label="Search inventory"
              className="w-full rounded-[12px] border border-line bg-surface py-2.5 pl-10 pr-9 text-sm text-ink placeholder:text-muted transition-colors focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted hover:text-ink"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 sm:w-48">
            <ArrowUpDown size={15} className="shrink-0 text-muted" aria-hidden="true" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort items by"
              className={selectClassName}
            >
              {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                <option key={key} value={key}>
                  Sort: {SORT_LABELS[key]}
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
        <div className="fv-fridge-shelf px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-semibold tracking-[-0.01em] text-navy">
            Your fridge is empty
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
            Add groceries manually or scan a receipt to keep track of what you have and when it expires.
          </p>
          {onNavigateToAdd && (
            <Button variant="primary" className="mt-5" onClick={onNavigateToAdd}>
              <Plus size={16} />
              <span>Add your first item</span>
            </Button>
          )}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="fv-fridge-shelf px-6 py-10 text-center">
          <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-navy">
            No items match your view
          </h2>
          <p className="mt-2 text-sm text-muted">
            Try clearing your search or expiration filter, or check your category visibility in Settings.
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
            Reset filters
          </Button>
        </div>
      ) : (
        <div className="space-y-7">
          {hasFilters && (
            <p className="text-xs text-muted">
              Showing {filteredItems.length} of {normalizedItems.length} item
              {normalizedItems.length === 1 ? '' : 's'}
            </p>
          )}

          {sortByCategory ? (
            groupedByCategory.map(({ category, items: catItems }) => {
              const isCollapsed = Boolean(collapsedCategories[category])
              const CatIcon = getCategoryIconComponent(category)
              const shelfId = `shelf-${category.toLowerCase()}`
              return (
                <section
                  key={category}
                  className={`fv-fridge-shelf ${isCollapsed ? 'pb-5' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => toggleCategoryCollapse(category)}
                    aria-expanded={!isCollapsed}
                    aria-controls={shelfId}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-t-[23px] px-4 pb-2.5 pt-3.5 text-left transition-colors hover:bg-surface-hover/60 sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CatIcon size={18} strokeWidth={1.8} className="shrink-0 text-primary-soft-ink" />
                      <h2 className="truncate font-display text-xl font-semibold tracking-[-0.01em] text-navy sm:text-2xl">
                        {category}
                      </h2>
                      <span className="font-display text-sm font-semibold text-muted tabular-nums">
                        {catItems.length}
                      </span>
                    </div>
                    <ChevronDown
                      size={18}
                      className={`shrink-0 text-muted transition-transform duration-200 ${
                        isCollapsed ? '-rotate-90' : 'rotate-0'
                      }`}
                    />
                  </button>

                  <div
                    id={shelfId}
                    aria-hidden={isCollapsed}
                    inert={isCollapsed}
                    className={`fv-collapse-panel grid transition-[grid-template-rows,opacity] duration-200 ease-out ${isCollapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'}`}
                  >
                    <div className="min-h-0 overflow-hidden px-3.5 pb-8 pt-1 sm:px-4">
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
                </section>
              )
            })
          ) : (
            <section
              className="fv-fridge-shelf px-3.5 pb-8 pt-4 sm:px-4"
              aria-label="All items"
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
      {showHowTo && <InventoryHowToTour onClose={closeHowTo} />}
    </div>
  )
}
