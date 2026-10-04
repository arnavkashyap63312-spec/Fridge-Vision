import { useState, useRef, useMemo } from 'react'
import ItemCard from '../components/ItemCard'
import ExpirationTracker from '../components/ExpirationTracker'
import CategoryFilter from '../components/CategoryFilter'
import { getCategoryIcon } from '../utils/categories'
import { useInventory } from '../hooks/useInventory'
import { useSettings } from '../context/useSettings'
import { CATEGORIES } from '../api/types'
import {
  type ExpirationCategory,
  getItemCategory,
  sortByExpiration,
} from '../utils/expiration'

interface Props {
  onNavigateToAdd?: () => void
}

export default function InventoryPage({ onNavigateToAdd }: Props) {
  const { items, loading, error, update, consume } = useInventory()
  const { sortByCategory, setSortByCategory } = useSettings()
  const [selectedCategory, setSelectedCategory] = useState<ExpirationCategory | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  // Dynamically include categories from items (both user-chosen and AI-extracted)
  const allCategories = useMemo(() => {
    const set = new Set<string>(CATEGORIES)
    for (const item of items) {
      if (item.category && item.category.trim()) {
        set.add(item.category.trim())
      }
    }
    return Array.from(set)
  }, [items])

  // Track explicitly disabled categories (default: none disabled)
  const [disabledCategories, setDisabledCategories] = useState<Set<string>>(() => new Set())

  const activeCategories = useMemo(
    () => new Set(allCategories.filter((c) => !disabledCategories.has(c))),
    [allCategories, disabledCategories]
  )

  const handleToggleCategory = (category: string) => {
    setDisabledCategories((prev) => {
      const next = new Set(prev)
      if (next.has(category)) {
        next.delete(category)
      } else {
        next.add(category)
      }
      return next
    })
  }

  const handleToggleAllCategories = (enableAll: boolean) => {
    if (enableAll) {
      setDisabledCategories(new Set())
    } else {
      setDisabledCategories(new Set(allCategories))
    }
  }

  // Count items per category
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const cat of allCategories) {
      counts[cat] = items.filter(
        (i) => (i.category || 'Other').toLowerCase() === cat.toLowerCase()
      ).length
    }
    return counts
  }, [allCategories, items])

  const handleSelectExpirationBlock = (cat: ExpirationCategory | null) => {
    setSelectedCategory(cat)
    if (cat) {
      setTimeout(() => {
        listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 50)
    }
  }

  // 1. Sort all items by expiration date (soonest first)
  const sortedItems = sortByExpiration(items)

  // 2. Filter by expiration category if clicked in tracker
  const expirationFiltered = selectedCategory
    ? sortedItems.filter((i) => getItemCategory(i) === selectedCategory)
    : sortedItems

  // 3. Filter by active category switches
  const displayItems = expirationFiltered.filter((i) =>
    activeCategories.has(i.category || 'Other')
  )

  // Categories that have matching items for grouped view
  const activeCategoriesWithItems = useMemo(() => {
    return allCategories.filter(
      (cat) =>
        activeCategories.has(cat) &&
        displayItems.some(
          (i) => (i.category || 'Other').toLowerCase() === cat.toLowerCase()
        )
    )
  }, [allCategories, activeCategories, displayItems])

  return (
    <div className="space-y-6">
      {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">{error}</p>}

      {/* Center Expiration Tracker Block */}
      {!loading && items.length > 0 && (
        <ExpirationTracker
          items={items}
          selectedCategory={selectedCategory}
          onSelectCategory={handleSelectExpirationBlock}
        />
      )}

      {/* Category Sorting & Visibility Switch Section */}
      {!loading && items.length > 0 && (
        <CategoryFilter
          categories={allCategories}
          activeCategories={activeCategories}
          onToggleCategory={handleToggleCategory}
          onToggleAll={handleToggleAllCategories}
          groupByCategory={sortByCategory}
          onToggleGroupBy={setSortByCategory}
          categoryCounts={categoryCounts}
        />
      )}

      {/* Inventory List Section */}
      <section ref={listRef} className="scroll-mt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-gray-900 dark:text-gray-100">
            In the fridge {!loading && <span className="font-normal text-gray-500 dark:text-gray-400">({items.length} total, {displayItems.length} shown)</span>}
          </h2>
          <div className="flex items-center gap-3">
            {selectedCategory && (
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 underline"
              >
                Clear expiration filter
              </button>
            )}
            {onNavigateToAdd && (
              <button
                type="button"
                onClick={onNavigateToAdd}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 underline"
              >
                + Add item
              </button>
            )}
          </div>
        </div>

        {/* Filter announcement banner if an expiration block is clicked */}
        {selectedCategory === 'red' && (
          <div className="mb-3 flex items-center justify-between rounded-lg border border-red-200 bg-red-100/90 px-3.5 py-2 text-xs font-semibold text-red-950 dark:border-emerald-800/80 dark:bg-emerald-950/70 dark:text-emerald-200">
            <span>
              {/* In dark mode this is the shade of green */}
              <span className="dark:hidden">🔴 </span>
              <span className="hidden dark:inline">🟢 </span>
              Showing items expiring in ≤ 10 days ({displayItems.length})
            </span>
            <button type="button" onClick={() => setSelectedCategory(null)} className="underline hover:opacity-80">
              Clear
            </button>
          </div>
        )}
        {selectedCategory === 'yellow' && (
          <div className="mb-3 flex items-center justify-between rounded-lg border border-amber-200 bg-amber-100/90 px-3.5 py-2 text-xs font-semibold text-amber-950 dark:border-sky-800/80 dark:bg-sky-950/70 dark:text-sky-200">
            <span>
              <span className="dark:hidden">🟡 </span>
              <span className="hidden dark:inline">🔵 </span>
              Showing items expiring in 10 to 20 days ({displayItems.length})
            </span>
            <button type="button" onClick={() => setSelectedCategory(null)} className="underline hover:opacity-80">
              Clear
            </button>
          </div>
        )}
        {selectedCategory === 'green' && (
          <div className="mb-3 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-100/90 px-3.5 py-2 text-xs font-semibold text-emerald-950 dark:border-purple-800/80 dark:bg-purple-950/70 dark:text-purple-200">
            <span>
              <span className="dark:hidden">🟢 </span>
              <span className="hidden dark:inline">🟣 </span>
              Showing items expiring in &gt; 20 days ({displayItems.length})
            </span>
            <button type="button" onClick={() => setSelectedCategory(null)} className="underline hover:opacity-80">
              Clear
            </button>
          </div>
        )}

        {loading ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading…</p>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
            <p className="text-base font-semibold text-gray-700 dark:text-gray-200 mb-1">Your fridge is empty</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Add items manually or scan a photo to get started.</p>
            {onNavigateToAdd && (
              <button
                type="button"
                onClick={onNavigateToAdd}
                className="rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                + Add your first item
              </button>
            )}
          </div>
        ) : displayItems.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500 shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
            <p className="mb-2 font-medium text-gray-700 dark:text-gray-200">No items match your active filters.</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
              Check if categories are turned off or try clearing your filters.
            </p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory(null)
                  handleToggleAllCategories(true)
                }}
                className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
              >
                Reset all filters
              </button>
            </div>
          </div>
        ) : sortByCategory ? (
          /* Grouped by Category View */
          <div className="space-y-4">
            {activeCategoriesWithItems.map((cat) => {
              const catItems = displayItems.filter(
                (i) => (i.category || 'Other').toLowerCase() === cat.toLowerCase()
              )
              return (
                <div key={cat} className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
                  <div className="mb-3 flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-2">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-gray-100">
                      <span>{getCategoryIcon(cat)}</span>
                      <span>{cat}</span>
                    </h3>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/70 dark:border-emerald-800 dark:text-emerald-300">
                      {catItems.length} item{catItems.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {catItems.map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        onUpdate={update}
                        onConsume={consume}
                        activeCategory={selectedCategory}
                      />
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        ) : (
          /* Standard Continuous Sorted List */
          <ul className="space-y-2">
            {displayItems.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                onUpdate={update}
                onConsume={consume}
                activeCategory={selectedCategory}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
