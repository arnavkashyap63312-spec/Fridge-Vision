import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowUpDown,
  ChevronDown,
  Plus,
  Search,
  X,
} from 'lucide-react'
import ItemCard from '../components/ItemCard'
import { Button, Card, selectClassName } from '../components/ui'
import { useInventory } from '../hooks/useInventory'
import { useSettings } from '../context/useSettings'
import { CATEGORIES, type FridgeItemPayload } from '../api/types'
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

export default function InventoryPage({ onNavigateToAdd }: Props) {
  const { items, loading, error, update, consume } = useInventory()
  const { sortByCategory, isCategoryActive, setAllCategoriesEnabled } = useSettings()

  const [selectedBucket, setSelectedBucket] = useState<ExpirationBucket | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('expiration')
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({})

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

  const toggleCategoryCollapse = (cat: string) => {
    setCollapsedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }))
  }

  const handleConsume = async (id: string, amount?: number) => {
    await consume(id, amount)
  }

  const handleUpdate = async (id: string, payload: FridgeItemPayload) => {
    await update(id, payload)
  }

  const hasFilters = Boolean(selectedBucket || searchQuery.trim())

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-navy">Inventory</h1>
          <p className="mt-1 text-sm text-muted">
            {loading
              ? 'Loading your kitchen items…'
              : `${normalizedItems.length} item${normalizedItems.length === 1 ? '' : 's'} tracked`}
          </p>
        </div>

        {onNavigateToAdd && (
          <Button variant="primary" onClick={onNavigateToAdd}>
            <Plus size={16} strokeWidth={2} />
            <span>Add Item</span>
          </Button>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2.5 rounded-[12px] border border-urgent-border bg-urgent-soft px-4 py-3 text-sm text-urgent-soft-ink">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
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
                  'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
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
              className="px-2 py-1.5 text-xs font-medium text-navy hover:underline cursor-pointer"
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
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink cursor-pointer"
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
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="skeleton h-16 rounded-[16px]" />
          ))}
        </div>
      ) : normalizedItems.length === 0 ? (
        <Card className="p-10 text-center">
          <h2 className="text-base font-semibold text-navy">Your fridge is empty</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted">
            Add groceries manually or scan a receipt to keep track of what you have and when it expires.
          </p>
          {onNavigateToAdd && (
            <Button variant="primary" className="mt-5" onClick={onNavigateToAdd}>
              <Plus size={16} />
              <span>Add your first item</span>
            </Button>
          )}
        </Card>
      ) : filteredItems.length === 0 ? (
        <Card className="p-8 text-center">
          <h2 className="text-base font-semibold text-navy">No items match your view</h2>
          <p className="mt-1 text-sm text-muted">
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
        </Card>
      ) : (
        <div className="space-y-4">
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
              return (
                <Card key={category} className="overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleCategoryCollapse(category)}
                    aria-expanded={!isCollapsed}
                    className={[
                      'flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-hover cursor-pointer',
                      !isCollapsed ? 'border-b border-line' : '',
                    ].join(' ')}
                  >
                    <div className="flex items-center gap-2.5">
                      <CatIcon size={16} strokeWidth={1.75} className="text-navy" />
                      <h2 className="text-sm font-semibold text-navy">{category}</h2>
                      <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted tabular-nums">
                        {catItems.length}
                      </span>
                    </div>
                    <ChevronDown
                      size={16}
                      className={`text-muted transition-transform duration-200 ${
                        isCollapsed ? '-rotate-90' : 'rotate-0'
                      }`}
                    />
                  </button>

                  {!isCollapsed && (
                    <ul className="divide-y divide-line">
                      {catItems.map((item) => (
                        <ItemCard
                          key={item.id}
                          item={item}
                          onUpdate={handleUpdate}
                          onConsume={handleConsume}
                        />
                      ))}
                    </ul>
                  )}
                </Card>
              )
            })
          ) : (
            <Card className="overflow-hidden">
              <ul className="divide-y divide-line">
                {filteredItems.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    onUpdate={handleUpdate}
                    onConsume={handleConsume}
                  />
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
