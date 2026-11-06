import { useState, useRef, useMemo } from 'react'
import ItemCard from '../components/ItemCard'
import ExpirationTracker from '../components/ExpirationTracker'
import Mascot from '../components/Mascot'
import Confetti from '../components/Confetti'
import { getCategoryIcon } from '../utils/categories'
import { useInventory } from '../hooks/useInventory'
import { useSettings } from '../context/useSettings'
import { CATEGORIES, type FridgeItemPayload } from '../api/types'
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
  const [showConfetti, setShowConfetti] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)

  /* Dynamic categories from items + defaults */
  const allCategories = useMemo(() => {
    const set = new Set<string>(CATEGORIES)
    for (const item of items) {
      if (item.category && item.category.trim()) set.add(item.category.trim())
    }
    return Array.from(set)
  }, [items])

  const handleSelectExpirationBlock = (cat: ExpirationCategory | null) => {
    setSelectedCategory(cat)
    if (cat) {
      setIsFridgeOpen(true)
      setTimeout(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    }
  }

  const handleConsume = async (id: string, amount?: number) => {
    await consume(id, amount)
    setShowConfetti(true)
  }

  const handleUpdate = async (id: string, payload: FridgeItemPayload) => {
    await update(id, payload)
  }

  const sortedItems        = sortByExpiration(items)
  const expirationFiltered = selectedCategory
    ? sortedItems.filter((i) => getItemCategory(i) === selectedCategory)
    : sortedItems
  const displayItems = expirationFiltered.filter((i) => isCategoryActive(i.category || 'Other'))

  const activeCategoriesWithItems = useMemo(() =>
    allCategories.filter(
      (cat) =>
        isCategoryActive(cat) &&
        displayItems.some((i) => (i.category || 'Other').toLowerCase() === cat.toLowerCase())
    ),
    [allCategories, isCategoryActive, displayItems]
  )

  return (
    <div className="space-y-5">
      {/* Celebration Confetti Burst */}
      <Confetti trigger={showConfetti} onComplete={() => setShowConfetti(false)} />

      {error && (
        <p className="animate-duo-slide-up rounded-2xl bg-red-100/80 p-3.5 text-sm font-bold text-red-800 dark:bg-red-950/70 dark:text-red-300 border border-red-200 dark:border-red-800">
          ⚠️ {error}
        </p>
      )}

      {/* Expiration tracker */}
      {!loading && items.length > 0 && (
        <ExpirationTracker
          items={items}
          selectedCategory={selectedCategory}
          onSelectCategory={handleSelectExpirationBlock}
        />
      )}

      {/* ── In-the-Fridge collapsible section ────────────────────── */}
      <section
        ref={listRef}
        className="scroll-mt-4 overflow-hidden rounded-3xl border border-gray-200/90 bg-white shadow-xs dark:border-white/8 dark:bg-[#1e2330] transition-all"
      >
        {/* Header / trigger */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100/90 bg-white px-5 py-3.5 dark:border-white/6 dark:bg-[#1e2330]">
          <button
            type="button"
            onClick={() => setIsFridgeOpen((prev) => !prev)}
            className="flex items-center gap-3 text-left group focus:outline-none cursor-pointer"
            aria-expanded={isFridgeOpen}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 transition-all duration-200 group-hover:scale-110 dark:bg-emerald-950/80 dark:text-emerald-300">
              <svg
                className={`h-4 w-4 transition-transform duration-300 ${isFridgeOpen ? 'rotate-180' : 'rotate-0'}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-black text-gray-900 dark:text-gray-100 text-base">
                  🧊 In the Fridge
                </h2>
                {!loading && (
                  <span className="animate-badge-bounce rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shadow-xs">
                    {displayItems.length}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-gray-400 dark:text-gray-500 font-medium">
                {isFridgeOpen ? 'Tap to collapse' : 'Tap to expand view'}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2.5">
            {selectedCategory && (
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="duo-btn-neutral px-3 py-1 text-xs cursor-pointer"
              >
                Clear Filter
              </button>
            )}
            {onNavigateToAdd && (
              <button
                type="button"
                onClick={onNavigateToAdd}
                className="duo-btn-emerald px-3.5 py-1.5 text-xs cursor-pointer flex items-center gap-1.5"
              >
                <span>➕</span>
                <span>Add Item</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible contents */}
        {isFridgeOpen && (
          <div className="animate-accordion p-4 sm:p-5 space-y-4">
            {/* Active filter announcement banners */}
            {selectedCategory === 'red' && (
              <div className="animate-jelly-pop flex items-center justify-between rounded-2xl border-2 border-red-300 bg-red-100/90 px-4 py-2.5 text-xs font-black text-red-950 dark:border-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-200">
                <span>🔥 Showing items expiring in ≤ 10 days ({displayItems.length})</span>
                <button type="button" onClick={() => setSelectedCategory(null)} className="underline cursor-pointer">Clear</button>
              </div>
            )}
            {selectedCategory === 'yellow' && (
              <div className="animate-jelly-pop flex items-center justify-between rounded-2xl border-2 border-amber-300 bg-amber-100/90 px-4 py-2.5 text-xs font-black text-amber-950 dark:border-sky-700 dark:bg-sky-950/80 dark:text-sky-200">
                <span>⚡ Showing items expiring in 10 to 20 days ({displayItems.length})</span>
                <button type="button" onClick={() => setSelectedCategory(null)} className="underline cursor-pointer">Clear</button>
              </div>
            )}
            {selectedCategory === 'green' && (
              <div className="animate-jelly-pop flex items-center justify-between rounded-2xl border-2 border-emerald-300 bg-emerald-100/90 px-4 py-2.5 text-xs font-black text-emerald-950 dark:border-purple-700 dark:bg-purple-950/80 dark:text-purple-200">
                <span>🌱 Showing items expiring in &gt; 20 days ({displayItems.length})</span>
                <button type="button" onClick={() => setSelectedCategory(null)} className="underline cursor-pointer">Clear</button>
              </div>
            )}

            {loading ? (
              /* Loading skeletons */
              <div className="space-y-2.5">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="skeleton h-16 rounded-2xl" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="animate-duo-slide-up flex flex-col items-center justify-center rounded-3xl border border-gray-100 bg-gray-50/70 p-8 text-center dark:border-white/6 dark:bg-white/3">
                <Mascot mood="waving" size="lg" speech="Your fridge is empty!" />
                <p className="mt-3 text-base font-extrabold text-gray-800 dark:text-gray-100">
                  Ready to stock up?
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 mb-5 max-w-xs">
                  Scan a receipt or add grocery items to unlock smart expiration alerts.
                </p>
                {onNavigateToAdd && (
                  <button
                    type="button"
                    onClick={onNavigateToAdd}
                    className="duo-btn-emerald px-5 py-2.5 text-xs cursor-pointer"
                  >
                    ➕ Add Your First Item
                  </button>
                )}
              </div>
            ) : displayItems.length === 0 ? (
              <div className="animate-duo-slide-up rounded-3xl border border-gray-100 bg-gray-50/70 p-6 text-center dark:border-white/6 dark:bg-white/3">
                <span className="text-3xl block mb-2">🔍</span>
                <p className="mb-1 font-bold text-gray-800 dark:text-gray-200 text-sm">
                  No items match this filter
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                  Check if categories are toggled off in Settings or reset filters.
                </p>
                <button
                  type="button"
                  onClick={() => { setSelectedCategory(null); setAllCategoriesEnabled(allCategories, true) }}
                  className="duo-btn-emerald px-4 py-2 text-xs cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            ) : sortByCategory ? (
              /* Grouped by category */
              <div className="space-y-4 stagger-children">
                {activeCategoriesWithItems.map((cat) => {
                  const catItems = displayItems.filter(
                    (i) => (i.category || 'Other').toLowerCase() === cat.toLowerCase()
                  )
                  return (
                    <div
                      key={cat}
                      className="animate-duo-slide-up rounded-2xl border border-gray-200/90 bg-white p-4 shadow-xs dark:border-white/8 dark:bg-[#161b27]"
                    >
                      <div className="mb-3 flex items-center justify-between border-b border-gray-100 dark:border-white/6 pb-2">
                        <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-gray-100">
                          <span className="text-lg hover-wiggle cursor-default">{getCategoryIcon(cat)}</span>
                          <span>{cat}</span>
                        </h3>
                        <span className="rounded-full bg-emerald-100 border border-emerald-200 px-2 py-0.5 text-xs font-black text-emerald-800 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-300">
                          {catItems.length}
                        </span>
                      </div>
                      <ul className="space-y-2.5 stagger-children">
                        {catItems.map((item) => (
                          <ItemCard
                            key={item.id}
                            item={item}
                            onUpdate={handleUpdate}
                            onConsume={handleConsume}
                            activeCategory={selectedCategory}
                          />
                        ))}
                      </ul>
                    </div>
                  )
                })}
              </div>
            ) : (
              /* Flat list */
              <ul className="space-y-2.5 stagger-children">
                {displayItems.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    onUpdate={handleUpdate}
                    onConsume={handleConsume}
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
