import type { FridgeItem } from '../api/types'
import {
  type ExpirationCategory,
  getItemCategory,
  formatDaysShort,
  sortByExpiration,
} from '../utils/expiration'

interface Props {
  items: FridgeItem[]
  selectedCategory: ExpirationCategory | null
  onSelectCategory: (category: ExpirationCategory | null) => void
}

export default function ExpirationTracker({
  items,
  selectedCategory,
  onSelectCategory,
}: Props) {
  const sorted = sortByExpiration(items)
  const redItems = sorted.filter((i) => getItemCategory(i) === 'red')
  const yellowItems = sorted.filter((i) => getItemCategory(i) === 'yellow')
  const greenItems = sorted.filter((i) => getItemCategory(i) === 'green')
  const noDateItems = sorted.filter((i) => getItemCategory(i) === 'none')

  const handleToggle = (cat: ExpirationCategory) => {
    if (selectedCategory === cat) {
      onSelectCategory(null)
    } else {
      onSelectCategory(cat)
    }
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-colors dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-gray-100">
            <span>⏳ Expiration Tracker</span>
          </h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            Items sorted by expiration date. Click a block to filter and manage those items.
          </p>
        </div>
        {selectedCategory && (
          <button
            type="button"
            onClick={() => onSelectCategory(null)}
            className="rounded-md bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            Show all ({items.length})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* Block 1: <= 10 days (Red in light mode, Shade of Green in dark mode) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => handleToggle('red')}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleToggle('red')}
          className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${
            selectedCategory === 'red'
              ? 'border-red-500 bg-red-100/90 ring-2 ring-red-400 shadow-md dark:border-emerald-400 dark:bg-emerald-950/90 dark:ring-2 dark:ring-emerald-400'
              : 'border-red-200 bg-red-50/70 hover:border-red-300 hover:bg-red-100/60 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:hover:border-emerald-600 dark:hover:bg-emerald-900/40'
          }`}
        >
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-red-900 dark:text-emerald-300">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-600 dark:bg-emerald-400 animate-pulse" />
                ≤ 10 Days Left
              </span>
              <span className="rounded-full bg-red-200 px-2.5 py-0.5 text-xs font-extrabold text-red-900 dark:bg-emerald-900/80 dark:text-emerald-200">
                {redItems.length}
              </span>
            </div>
            <p className="mb-3 text-[11px] font-semibold text-red-700 dark:text-emerald-400">
              Urgent / Expiring soon
            </p>

            {/* Item list sorted by expiration date */}
            <div className="space-y-1.5">
              {redItems.length === 0 ? (
                <p className="text-[11px] italic text-red-600/70 dark:text-emerald-500/70">No urgent items</p>
              ) : (
                redItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-md bg-white/70 px-2 py-1 text-xs text-red-950 shadow-xs dark:bg-emerald-900/40 dark:text-emerald-100"
                  >
                    <span className="truncate font-medium pr-1">{item.item_name}</span>
                    <span className="shrink-0 rounded bg-red-200/80 px-1.5 py-0.5 text-[10px] font-bold text-red-800 dark:bg-emerald-800/80 dark:text-emerald-200">
                      {formatDaysShort(item.expiration_date)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-3 border-t border-red-200/70 pt-2 text-[11px] font-medium text-red-800 flex items-center justify-between dark:border-emerald-800/60 dark:text-emerald-300">
            <span>{selectedCategory === 'red' ? '✓ Filter active' : 'Click to view & edit'}</span>
            <span>{selectedCategory === 'red' ? '✕' : '→'}</span>
          </div>
        </div>

        {/* Block 2: 10 to 20 days (Yellow in light mode, Light Blue in dark mode) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => handleToggle('yellow')}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleToggle('yellow')}
          className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${
            selectedCategory === 'yellow'
              ? 'border-amber-500 bg-amber-100/90 ring-2 ring-amber-400 shadow-md dark:border-sky-400 dark:bg-sky-950/90 dark:ring-2 dark:ring-sky-400'
              : 'border-amber-200 bg-amber-50/70 hover:border-amber-300 hover:bg-amber-100/60 dark:border-sky-800/70 dark:bg-sky-950/40 dark:hover:border-sky-600 dark:hover:bg-sky-900/40'
          }`}
        >
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-sky-300">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500 dark:bg-sky-400" />
                10 to 20 Days
              </span>
              <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-xs font-extrabold text-amber-900 dark:bg-sky-900/80 dark:text-sky-200">
                {yellowItems.length}
              </span>
            </div>
            <p className="mb-3 text-[11px] font-semibold text-amber-700 dark:text-sky-400">
              Expiring soon-ish
            </p>

            {/* Item list sorted by expiration date */}
            <div className="space-y-1.5">
              {yellowItems.length === 0 ? (
                <p className="text-[11px] italic text-amber-600/70 dark:text-sky-500/70">No items in this range</p>
              ) : (
                yellowItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-md bg-white/70 px-2 py-1 text-xs text-amber-950 shadow-xs dark:bg-sky-900/40 dark:text-sky-100"
                  >
                    <span className="truncate font-medium pr-1">{item.item_name}</span>
                    <span className="shrink-0 rounded bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-sky-800/80 dark:text-sky-200">
                      {formatDaysShort(item.expiration_date)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-3 border-t border-amber-200/70 pt-2 text-[11px] font-medium text-amber-800 flex items-center justify-between dark:border-sky-800/60 dark:text-sky-300">
            <span>{selectedCategory === 'yellow' ? '✓ Filter active' : 'Click to view & edit'}</span>
            <span>{selectedCategory === 'yellow' ? '✕' : '→'}</span>
          </div>
        </div>

        {/* Block 3: > 20 days (Green in light mode, Dark Purple in dark mode) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => handleToggle('green')}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleToggle('green')}
          className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${
            selectedCategory === 'green'
              ? 'border-emerald-500 bg-emerald-100/90 ring-2 ring-emerald-400 shadow-md dark:border-purple-400 dark:bg-purple-950/90 dark:ring-2 dark:ring-purple-400'
              : 'border-emerald-200 bg-emerald-50/70 hover:border-emerald-300 hover:bg-emerald-100/60 dark:border-purple-800/80 dark:bg-purple-950/50 dark:hover:border-purple-600 dark:hover:bg-purple-900/50'
          }`}
        >
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-purple-300">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500 dark:bg-purple-400" />
                &gt; 20 Days Left
              </span>
              <span className="rounded-full bg-emerald-200 px-2.5 py-0.5 text-xs font-extrabold text-emerald-900 dark:bg-purple-900/90 dark:text-purple-200">
                {greenItems.length}
              </span>
            </div>
            <p className="mb-3 text-[11px] font-semibold text-emerald-700 dark:text-purple-400">
              Fresh & plenty of time
            </p>

            {/* Item list sorted by expiration date */}
            <div className="space-y-1.5">
              {greenItems.length === 0 ? (
                <p className="text-[11px] italic text-emerald-600/70 dark:text-purple-500/70">No items in this range</p>
              ) : (
                greenItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-md bg-white/70 px-2 py-1 text-xs text-emerald-950 shadow-xs dark:bg-purple-900/50 dark:text-purple-100"
                  >
                    <span className="truncate font-medium pr-1">{item.item_name}</span>
                    <span className="shrink-0 rounded bg-emerald-200/80 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-purple-800/90 dark:text-purple-200">
                      {formatDaysShort(item.expiration_date)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-3 border-t border-emerald-200/70 pt-2 text-[11px] font-medium text-emerald-800 flex items-center justify-between dark:border-purple-800/60 dark:text-purple-300">
            <span>{selectedCategory === 'green' ? '✓ Filter active' : 'Click to view & edit'}</span>
            <span>{selectedCategory === 'green' ? '✕' : '→'}</span>
          </div>
        </div>
      </div>

      {noDateItems.length > 0 && (
        <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2.5 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
          <span>
            ⚪ {noDateItems.length} item{noDateItems.length === 1 ? '' : 's'} without an expiration date
          </span>
          {selectedCategory && (
            <button
              type="button"
              onClick={() => onSelectCategory(null)}
              className="font-medium text-emerald-700 hover:text-emerald-800 underline dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              Show all items
            </button>
          )}
        </div>
      )}
    </section>
  )
}
