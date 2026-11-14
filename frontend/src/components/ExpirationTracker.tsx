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
  const sorted      = sortByExpiration(items)
  const redItems    = sorted.filter((i) => getItemCategory(i) === 'red')
  const yellowItems = sorted.filter((i) => getItemCategory(i) === 'yellow')
  const greenItems  = sorted.filter((i) => getItemCategory(i) === 'green')
  const noDateItems = sorted.filter((i) => getItemCategory(i) === 'none')

  const handleToggle = (cat: ExpirationCategory) => {
    onSelectCategory(selectedCategory === cat ? null : cat)
  }

  /* Duolingo tactile 3D block base */
  const blockBase =
    'flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition-all duration-150 cursor-pointer select-none active:translate-y-1'

  return (
    <section className="animate-duo-slide-up rounded-3xl border border-gray-200/90 bg-white p-5 shadow-xs dark:border-white/8 dark:bg-[#1e2330]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-2xl animate-duo-float">⏳</span>
          <div>
            <h2 className="text-base font-extrabold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              Expiration Tracker
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Interactive freshness meter. Click a block to filter items.
            </p>
          </div>
        </div>
        {selectedCategory && (
          <button
            type="button"
            onClick={() => onSelectCategory(null)}
            className="duo-btn-neutral px-3 py-1 text-xs"
          >
            Show All ({items.length})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">

        {/* ── Block 1: ≤ 10 days (Red / Urgent) ──────────────── */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => handleToggle('red')}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleToggle('red')}
          className={`${blockBase} ${
            selectedCategory === 'red'
              ? 'border-red-500 bg-red-100 shadow-[0_2px_0_#ef4444] translate-y-1 ring-2 ring-red-400 dark:border-emerald-400 dark:bg-emerald-950/90 dark:ring-emerald-400 dark:shadow-[0_2px_0_#10b981]'
              : 'border-red-300 bg-red-50/70 shadow-[0_4px_0_#fca5a5] hover:-translate-y-0.5 hover:shadow-[0_5px_0_#f87171] dark:border-emerald-800/80 dark:bg-emerald-950/40 dark:shadow-[0_4px_0_#065f46] dark:hover:shadow-[0_5px_0_#059669]'
          }`}
        >
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-black text-red-900 dark:text-emerald-300">
                <span className="text-sm">🔥</span>
                ≤ 10 Days Left
              </span>
              <span className="animate-badge-bounce rounded-full bg-red-200 px-2.5 py-0.5 text-xs font-black text-red-900 shadow-xs dark:bg-emerald-900 dark:text-emerald-200">
                {redItems.length}
              </span>
            </div>
            <p className="mb-3 text-[11px] font-bold text-red-700 dark:text-emerald-400">
              Urgent / Expiring soon
            </p>
            <div className="space-y-1.5">
              {redItems.length === 0 ? (
                <p className="text-[11px] italic text-red-500/70 dark:text-emerald-500/60">No urgent items! 🎉</p>
              ) : (
                redItems.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl bg-white/80 px-2.5 py-1 text-xs text-red-950 shadow-xs dark:bg-emerald-900/50 dark:text-emerald-100"
                  >
                    <span className="truncate font-semibold pr-1">{item.item_name}</span>
                    <span className="shrink-0 rounded-md bg-red-200/90 px-1.5 py-0.5 text-[10px] font-extrabold text-red-800 dark:bg-emerald-800 dark:text-emerald-200">
                      {formatDaysShort(item.expiration_date)}
                    </span>
                  </div>
                ))
              )}
              {redItems.length > 3 && (
                <p className="text-[10px] font-bold text-red-600 dark:text-emerald-400 text-center pt-0.5">
                  +{redItems.length - 3} more
                </p>
              )}
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-red-200/80 pt-2 text-[11px] font-extrabold text-red-800 dark:border-emerald-800/60 dark:text-emerald-300">
            <span>{selectedCategory === 'red' ? '✓ Filter active' : 'Click to filter'}</span>
            <span className="text-xs">{selectedCategory === 'red' ? '✕' : '👉'}</span>
          </div>
        </div>

        {/* ── Block 2: 10–20 days (Amber) ────────────────────── */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => handleToggle('yellow')}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleToggle('yellow')}
          className={`${blockBase} ${
            selectedCategory === 'yellow'
              ? 'border-amber-500 bg-amber-100 shadow-[0_2px_0_#f59e0b] translate-y-1 ring-2 ring-amber-400 dark:border-sky-400 dark:bg-sky-950/90 dark:ring-sky-400 dark:shadow-[0_2px_0_#0284c7]'
              : 'border-amber-300 bg-amber-50/70 shadow-[0_4px_0_#fde68a] hover:-translate-y-0.5 hover:shadow-[0_5px_0_#fcd34d] dark:border-sky-800/80 dark:bg-sky-950/40 dark:shadow-[0_4px_0_#075985] dark:hover:shadow-[0_5px_0_#0284c7]'
          }`}
        >
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-black text-amber-900 dark:text-sky-300">
                <span className="text-sm">⚡</span>
                10 to 20 Days
              </span>
              <span className="animate-badge-bounce rounded-full bg-amber-200 px-2.5 py-0.5 text-xs font-black text-amber-900 shadow-xs dark:bg-sky-900 dark:text-sky-200">
                {yellowItems.length}
              </span>
            </div>
            <p className="mb-3 text-[11px] font-bold text-amber-700 dark:text-sky-400">
              Expiring soon-ish
            </p>
            <div className="space-y-1.5">
              {yellowItems.length === 0 ? (
                <p className="text-[11px] italic text-amber-500/70 dark:text-sky-500/60">No items in this range</p>
              ) : (
                yellowItems.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl bg-white/80 px-2.5 py-1 text-xs text-amber-950 shadow-xs dark:bg-sky-900/50 dark:text-sky-100"
                  >
                    <span className="truncate font-semibold pr-1">{item.item_name}</span>
                    <span className="shrink-0 rounded-md bg-amber-200/90 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800 dark:bg-sky-800 dark:text-sky-200">
                      {formatDaysShort(item.expiration_date)}
                    </span>
                  </div>
                ))
              )}
              {yellowItems.length > 3 && (
                <p className="text-[10px] font-bold text-amber-600 dark:text-sky-400 text-center pt-0.5">
                  +{yellowItems.length - 3} more
                </p>
              )}
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-amber-200/80 pt-2 text-[11px] font-extrabold text-amber-800 dark:border-sky-800/60 dark:text-sky-300">
            <span>{selectedCategory === 'yellow' ? '✓ Filter active' : 'Click to filter'}</span>
            <span className="text-xs">{selectedCategory === 'yellow' ? '✕' : '👉'}</span>
          </div>
        </div>

        {/* ── Block 3: > 20 days (Emerald) ────────────────────── */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => handleToggle('green')}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleToggle('green')}
          className={`${blockBase} ${
            selectedCategory === 'green'
              ? 'border-emerald-500 bg-emerald-100 shadow-[0_2px_0_#10b981] translate-y-1 ring-2 ring-emerald-400 dark:border-purple-400 dark:bg-purple-950/90 dark:ring-purple-400 dark:shadow-[0_2px_0_#7c3aed]'
              : 'border-emerald-300 bg-emerald-50/70 shadow-[0_4px_0_#a7f3d0] hover:-translate-y-0.5 hover:shadow-[0_5px_0_#6ee7b7] dark:border-purple-800/80 dark:bg-purple-950/40 dark:shadow-[0_4px_0_#581c87] dark:hover:shadow-[0_5px_0_#7c3aed]'
          }`}
        >
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-black text-emerald-900 dark:text-purple-300">
                <span className="text-sm">🌱</span>
                &gt; 20 Days Left
              </span>
              <span className="animate-badge-bounce rounded-full bg-emerald-200 px-2.5 py-0.5 text-xs font-black text-emerald-900 shadow-xs dark:bg-purple-900 dark:text-purple-200">
                {greenItems.length}
              </span>
            </div>
            <p className="mb-3 text-[11px] font-bold text-emerald-700 dark:text-purple-400">
              Fresh &amp; plenty of time
            </p>
            <div className="space-y-1.5">
              {greenItems.length === 0 ? (
                <p className="text-[11px] italic text-emerald-500/70 dark:text-purple-500/60">No items in this range</p>
              ) : (
                greenItems.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl bg-white/80 px-2.5 py-1 text-xs text-emerald-950 shadow-xs dark:bg-purple-900/50 dark:text-purple-100"
                  >
                    <span className="truncate font-semibold pr-1">{item.item_name}</span>
                    <span className="shrink-0 rounded-md bg-emerald-200/90 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:bg-purple-800 dark:text-purple-200">
                      {formatDaysShort(item.expiration_date)}
                    </span>
                  </div>
                ))
              )}
              {greenItems.length > 3 && (
                <p className="text-[10px] font-bold text-emerald-600 dark:text-purple-400 text-center pt-0.5">
                  +{greenItems.length - 3} more
                </p>
              )}
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-emerald-200/80 pt-2 text-[11px] font-extrabold text-emerald-800 dark:border-purple-800/60 dark:text-purple-300">
            <span>{selectedCategory === 'green' ? '✓ Filter active' : 'Click to filter'}</span>
            <span className="text-xs">{selectedCategory === 'green' ? '✕' : '👉'}</span>
          </div>
        </div>
      </div>

      {noDateItems.length > 0 && (
        <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2.5 text-xs text-gray-400 dark:border-white/6 dark:text-gray-500 font-medium">
          <span>⚪ {noDateItems.length} item{noDateItems.length === 1 ? '' : 's'} without expiration date</span>
          {selectedCategory && (
            <button
              type="button"
              onClick={() => onSelectCategory(null)}
              className="font-bold text-emerald-600 hover:text-emerald-500 underline dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              Show all items
            </button>
          )}
        </div>
      )}
    </section>
  )
}
