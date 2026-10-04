import { useState, useRef } from 'react'
import ItemCard from '../components/ItemCard'
import ItemForm from '../components/ItemForm'
import ExpirationTracker from '../components/ExpirationTracker'
import { useInventory } from '../hooks/useInventory'
import {
  type ExpirationCategory,
  getItemCategory,
  sortByExpiration,
} from '../utils/expiration'

export default function InventoryPage() {
  const { items, loading, error, add, update, consume } = useInventory()
  const [selectedCategory, setSelectedCategory] = useState<ExpirationCategory | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const handleSelectCategory = (cat: ExpirationCategory | null) => {
    setSelectedCategory(cat)
    if (cat) {
      setTimeout(() => {
        listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 50)
    }
  }

  const sortedItems = sortByExpiration(items)
  const displayItems = selectedCategory
    ? sortedItems.filter((i) => getItemCategory(i) === selectedCategory)
    : sortedItems

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Add item</h2>
        <ItemForm submitLabel="Add" onSubmit={add} />
      </section>

      {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {/* Center Expiration Tracker Block */}
      {!loading && items.length > 0 && (
        <ExpirationTracker
          items={items}
          selectedCategory={selectedCategory}
          onSelectCategory={handleSelectCategory}
        />
      )}

      <section ref={listRef} className="scroll-mt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-gray-900">
            In the fridge {!loading && <span className="font-normal text-gray-500">({items.length})</span>}
          </h2>
          {selectedCategory && (
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline"
            >
              Clear filter (Show all {items.length})
            </button>
          )}
        </div>

        {/* Filter announcement banner if a block is clicked */}
        {selectedCategory === 'red' && (
          <div className="mb-3 flex items-center justify-between rounded-lg border border-red-200 bg-red-100/90 px-3.5 py-2 text-xs font-semibold text-red-950">
            <span>🔴 Showing items expiring in ≤ 10 days ({displayItems.length})</span>
            <button type="button" onClick={() => setSelectedCategory(null)} className="underline hover:text-red-800">
              Clear
            </button>
          </div>
        )}
        {selectedCategory === 'yellow' && (
          <div className="mb-3 flex items-center justify-between rounded-lg border border-amber-200 bg-amber-100/90 px-3.5 py-2 text-xs font-semibold text-amber-950">
            <span>🟡 Showing items expiring in 10 to 20 days ({displayItems.length})</span>
            <button type="button" onClick={() => setSelectedCategory(null)} className="underline hover:text-amber-800">
              Clear
            </button>
          </div>
        )}
        {selectedCategory === 'green' && (
          <div className="mb-3 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-100/90 px-3.5 py-2 text-xs font-semibold text-emerald-950">
            <span>🟢 Showing items expiring in &gt; 20 days ({displayItems.length})</span>
            <button type="button" onClick={() => setSelectedCategory(null)} className="underline hover:text-emerald-800">
              Clear
            </button>
          </div>
        )}

        {loading ? (
          <p className="text-sm text-gray-500">Loading…</p>
        ) : displayItems.length === 0 ? (
          <div className="rounded-lg border border-gray-200 bg-white p-6 text-center text-sm text-gray-500 shadow-sm">
            {selectedCategory ? (
              <div>
                <p className="mb-2">No items found in this expiration range.</p>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                >
                  View all items
                </button>
              </div>
            ) : (
              <p>Nothing here yet. Add an item or scan a photo.</p>
            )}
          </div>
        ) : (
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

