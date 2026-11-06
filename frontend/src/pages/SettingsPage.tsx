import { useMemo } from 'react'
import { useSettings } from '../context/useSettings'
import { useInventory } from '../hooks/useInventory'
import Mascot from '../components/Mascot'
import { CATEGORIES } from '../api/types'
import { getCategoryIcon } from '../utils/categories'

export default function SettingsPage() {
  const {
    darkMode,
    toggleDarkMode,
    sortByCategory,
    toggleSortByCategory,
    disabledCategories,
    toggleCategory,
    setAllCategoriesEnabled,
    isCategoryActive,
  } = useSettings()

  const { items } = useInventory()

  const allCategories = useMemo(() => {
    const set = new Set<string>(CATEGORIES)
    for (const item of items) {
      if (item.category && item.category.trim()) set.add(item.category.trim())
    }
    return Array.from(set)
  }, [items])

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const cat of allCategories) {
      counts[cat] = items.filter(
        (i) => (i.category || 'Other').toLowerCase() === cat.toLowerCase()
      ).length
    }
    return counts
  }, [allCategories, items])

  const allEnabled  = allCategories.length > 0 && allCategories.every((c) => isCategoryActive(c))
  const noneEnabled = allCategories.every((c) => !isCategoryActive(c))

  return (
    <div className="space-y-5">
      <div className="animate-duo-slide-up rounded-3xl border border-gray-200/90 bg-white p-6 shadow-xs dark:border-white/8 dark:bg-[#1e2330]">
        <div className="flex items-center gap-3">
          <Mascot size="sm" mood="happy" speech="Customise!" />
          <div>
            <h2 className="text-base font-black text-gray-900 dark:text-gray-100">
              Settings &amp; Preferences
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Tune your fridge vision experience to suit your kitchen habits.
            </p>
          </div>
        </div>

        <div className="mt-6 divide-y divide-gray-100 dark:divide-white/6">

          {/* ── Dark Mode ───────────────────────────────────────── */}
          <div className="py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="pr-4">
              <div className="flex items-center gap-2">
                <span className="text-lg">{darkMode ? '🌙' : '☀️'}</span>
                <span className="text-sm font-extrabold text-gray-900 dark:text-gray-100">Dark Mode</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-black border ${
                    darkMode
                      ? 'bg-purple-900/60 text-purple-200 border-purple-700/60'
                      : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                  }`}
                >
                  {darkMode ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                Switches the entire interface to a stylish slate-charcoal palette.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={darkMode}
              onClick={toggleDarkMode}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-300 focus:outline-none shadow-inner ${
                darkMode ? 'bg-purple-600 shadow-[0_3px_0_#4c1d95]' : 'bg-gray-300 shadow-[0_3px_0_#9ca3af]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition-transform duration-300 ${
                  darkMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Color scheme legend */}
          <div className="py-4 px-4 rounded-2xl bg-gray-50 dark:bg-white/4 border border-gray-100 dark:border-white/6 text-xs my-1">
            <span className="font-extrabold text-gray-700 dark:text-gray-300 block mb-2">
              Expiration Color Scheme:
            </span>
            {darkMode ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="flex items-center gap-2 rounded-xl bg-purple-950/70 border border-purple-800 px-3 py-1.5 text-purple-300 font-bold">
                  <span className="h-2.5 w-2.5 rounded-full bg-purple-400 animate-pulse" />
                  <span>≤ 10 Days: Purple</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-sky-950/70 border border-sky-800 px-3 py-1.5 text-sky-300 font-bold">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                  <span>10–20 Days: Sky Blue</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-emerald-950/70 border border-emerald-800 px-3 py-1.5 text-emerald-300 font-bold">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span>&gt; 20 Days: Green</span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="flex items-center gap-2 rounded-xl bg-red-100 border border-red-300 px-3 py-1.5 text-red-900 font-bold">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-600 animate-pulse" />
                  <span>≤ 10 Days: Red</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-amber-100 border border-amber-300 px-3 py-1.5 text-amber-900 font-bold">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  <span>10–20 Days: Amber</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-emerald-100 border border-emerald-300 px-3 py-1.5 text-emerald-900 font-bold">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <span>&gt; 20 Days: Mint Green</span>
                </div>
              </div>
            )}
          </div>

          {/* ── Sort by Category ────────────────────────────────── */}
          <div className="py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="pr-4">
              <div className="flex items-center gap-2">
                <span className="text-lg">🏷️</span>
                <span className="text-sm font-extrabold text-gray-900 dark:text-gray-100">Group by Category</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-black border ${
                    sortByCategory
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800'
                      : 'bg-gray-100 text-gray-600 border-gray-200 dark:bg-white/8 dark:text-gray-400 dark:border-white/10'
                  }`}
                >
                  {sortByCategory ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                Groups items into neat food sections (Dairy, Produce, Meat, Bakery, etc.).
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={sortByCategory}
              onClick={toggleSortByCategory}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-300 focus:outline-none shadow-inner ${
                sortByCategory ? 'bg-emerald-600 shadow-[0_3px_0_#059669]' : 'bg-gray-300 shadow-[0_3px_0_#9ca3af]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition-transform duration-300 ${
                  sortByCategory ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* ── Category Visibility ─────────────────────────────── */}
          <div className="py-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg">🗂️</span>
                  <span className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
                    Category Filters
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {allCategories.length - disabledCategories.length} / {allCategories.length} active
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                  Toggle categories you want to track on your dashboard.
                </p>
              </div>

              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  disabled={allEnabled}
                  onClick={() => setAllCategoriesEnabled(allCategories, true)}
                  className="duo-btn-neutral px-2.5 py-1 text-xs cursor-pointer disabled:opacity-40"
                >
                  Turn All On
                </button>
                <button
                  type="button"
                  disabled={noneEnabled}
                  onClick={() => setAllCategoriesEnabled(allCategories, false)}
                  className="duo-btn-neutral px-2.5 py-1 text-xs cursor-pointer disabled:opacity-40"
                >
                  Turn All Off
                </button>
              </div>
            </div>

            {/* Category switches grid styled like Duolingo skills */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 pt-1">
              {allCategories.map((category) => {
                const isEnabled = isCategoryActive(category)
                const count = categoryCounts[category] ?? 0

                return (
                  <div
                    key={category}
                    onClick={() => toggleCategory(category)}
                    className={`flex items-center justify-between rounded-2xl border-2 px-3.5 py-2.5 text-xs font-bold transition-all duration-150 cursor-pointer select-none active:translate-y-1 ${
                      isEnabled
                        ? 'border-emerald-300 bg-emerald-50 text-gray-900 shadow-[0_3px_0_#a7f3d0] dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200 dark:shadow-[0_3px_0_#065f46]'
                        : 'border-gray-200 bg-gray-50/70 text-gray-400 shadow-[0_3px_0_#e5e7eb] dark:border-white/8 dark:bg-white/3 dark:text-gray-600 dark:shadow-[0_3px_0_rgba(0,0,0,0.4)]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2 pr-1">
                      <span className="text-base shrink-0">{getCategoryIcon(category)}</span>
                      <span className="truncate">{category}</span>
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                          isEnabled
                            ? 'bg-emerald-200 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-200'
                            : 'bg-gray-200 text-gray-500 dark:bg-white/10 dark:text-gray-500'
                        }`}
                      >
                        {count}
                      </span>
                    </div>

                    <div
                      className={`relative inline-flex h-4 w-7 shrink-0 rounded-full transition-colors duration-200 ${
                        isEnabled ? 'bg-emerald-600' : 'bg-gray-300 dark:bg-gray-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-xs transition-transform duration-200 mt-0.5 ml-0.5 ${
                          isEnabled ? 'translate-x-3' : 'translate-x-0'
                        }`}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
