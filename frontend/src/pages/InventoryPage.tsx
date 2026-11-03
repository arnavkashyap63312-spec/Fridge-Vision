import { useState, useRef, useMemo } from 'react'
import ItemCard from '../components/ItemCard'
import ExpirationTracker from '../components/ExpirationTracker'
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
  const { sortByCategory, isCategoryActive, setAllCategoriesEnabled } = useSettings()
  const [selectedCategory, setSelectedCategory] = useState<ExpirationCategory | null>(null)
  const [isFridgeOpen, setIsFridgeOpen] = useState(true)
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

  const handleSelectExpirationBlock = (cat: ExpirationCategory | null) => {
    setSelectedCategory(cat)
    if (cat) {
      setIsFridgeOpen(true)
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

  // 3. Filter by active category switches (configured in Settings)
  const displayItems = expirationFiltered.filter((i) =>
    isCategoryActive(i.category || 'Other')
  )

  // Categories that have matching items for grouped view
  const activeCategoriesWithItems = useMemo(() => {
    return allCategories.filter(
      (cat) =>
        isCategoryActive(cat) &&
        displayItems.some(
          (i) => (i.category || 'Other').toLowerCase() === cat.toLowerCase()
        )
    )
  }, [allCategories, isCategoryActive, displayItems])

  return (
    <div className="space-y-6">
      {error && (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </p>
      )}

      {/* Center Expiration Tracker Block */}
      {!loading && items.length > 0 && (
        <ExpirationTracker
          items={items}
          selectedCategory={selectedCategory}
          onSelectCategory={handleSelectExpirationBlock}
        />
      )}

      {/* Dropdown Menu Section: In the Fridge */}
      <section
        ref={listRef}
        className="scroll-mt-4 rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 transition-all overflow-hidden"
      >
        {/* Dropdown Header / Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
          <button
            type="button"
            onClick={() => setIsFridgeOpen((prev) => !prev)}
            className="flex items-center gap-2.5 text-left group focus:outline-none cursor-pointer"
            aria-expanded={isFridgeOpen}
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:group-hover:bg-emerald-900/60">
              <svg
                className={`h-4 w-4 transition-transform duration-200 ${
                  isFridgeOpen ? 'rotate-180' : 'rotate-0'
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-gray-900 dark:text-gray-100 text-sm sm:text-base">
                  🧊 In the fridge
                </h2>
                {!loading && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {displayItems.length} {displayItems.length === 1 ? 'item' : 'items'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {isFridgeOpen ? 'Click to collapse section' : 'Click to drop down fridge items'}
              </p>
            </div>
          </button>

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
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors flex items-center gap-1"
              >
                <span>+ Add item</span>
              </button>
            )}
          </div>
        </div>

        {/* Dropdown Menu Contents */}
        {isFridgeOpen && (
          <div className="p-4 space-y-4">
            {/* Filter announcement banner if an expiration block is clicked */}
            {selectedCategory === 'red' && (
              <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-100/90 px-3.5 py-2 text-xs font-semibold text-red-950 dark:border-emerald-800/80 dark:bg-emerald-950/70 dark:text-emerald-200">
                <span>
                  <span className="dark:hidden">🔴 </span>
                  <span className="hidden dark:inline">🟢 </span>
                  Showing items expiring in ≤ 10 days ({displayItems.length})
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="underline hover:opacity-80"
                >
                  Clear
                </button>
              </div>
            )}
            {selectedCategory === 'yellow' && (
              <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-100/90 px-3.5 py-2 text-xs font-semibold text-amber-950 dark:border-sky-800/80 dark:bg-sky-950/70 dark:text-sky-200">
                <span>
                  <span className="dark:hidden">🟡 </span>
                  <span className="hidden dark:inline">🔵 </span>
                  Showing items expiring in 10 to 20 days ({displayItems.length})
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="underline hover:opacity-80"
                >
                  Clear
                </button>
              </div>
            )}
            {selectedCategory === 'green' && (
              <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-100/90 px-3.5 py-2 text-xs font-semibold text-emerald-950 dark:border-purple-800/80 dark:bg-purple-950/70 dark:text-purple-200">
                <span>
                  <span className="dark:hidden">🟢 </span>
                  <span className="hidden dark:inline">🟣 </span>
                  Showing items expiring in &gt; 20 days ({displayItems.length})
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="underline hover:opacity-80"
                >
                  Clear
                </button>
              </div>
            )}

            {loading ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Loading…</p>
            ) : items.length === 0 ? (
              <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-8 text-center text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-400">
                <p className="text-base font-semibold text-gray-700 dark:text-gray-200 mb-1">
                  Your fridge is empty
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                  Add items manually or scan a photo to get started.
                </p>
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
              <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-6 text-center text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-400">
                <p className="mb-2 font-medium text-gray-700 dark:text-gray-200">
                  No items match your active filters.
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                  Check if categories are turned off in Settings or try clearing your filters.
                </p>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory(null)
                      setAllCategoriesEnabled(allCategories, true)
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
                    <div
                      key={cat}
                      className="rounded-xl border border-gray-200 bg-white p-4 shadow-2xs dark:border-gray-800 dark:bg-gray-900"
                    >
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
          </div>
        )}
      </section>
    </div>
  )
}
