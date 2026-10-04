import { getCategoryIcon } from '../utils/categories'

interface Props {
  categories: string[]
  activeCategories: Set<string>
  onToggleCategory: (category: string) => void
  onToggleAll: (enableAll: boolean) => void
  groupByCategory: boolean
  onToggleGroupBy: (groupBy: boolean) => void
  categoryCounts: Record<string, number>
}

export default function CategoryFilter({
  categories,
  activeCategories,
  onToggleCategory,
  onToggleAll,
  groupByCategory,
  onToggleGroupBy,
  categoryCounts,
}: Props) {
  const allEnabled = categories.length > 0 && categories.every((c) => activeCategories.has(c))
  const noneEnabled = categories.every((c) => !activeCategories.has(c))

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-colors dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3 dark:border-gray-800">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-gray-100">
            <span>🏷️ Categories</span>
          </h3>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            Sort and toggle categories on or off
          </p>
        </div>

        {/* Master Group by Category Switch */}
        <div className="flex items-center gap-2.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 dark:border-gray-700 dark:bg-gray-800">
          <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">Group by Category</span>
          <button
            type="button"
            role="switch"
            aria-checked={groupByCategory}
            onClick={() => onToggleGroupBy(!groupByCategory)}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              groupByCategory ? 'bg-emerald-600' : 'bg-gray-300 dark:bg-gray-600'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                groupByCategory ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="mt-3">
        <div className="mb-2.5 flex items-center justify-between text-xs">
          <span className="font-semibold text-gray-600 dark:text-gray-400">Category Switches:</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={allEnabled}
              onClick={() => onToggleAll(true)}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 disabled:opacity-40 underline"
            >
              Turn all on
            </button>
            <span className="text-gray-300 dark:text-gray-600">|</span>
            <button
              type="button"
              disabled={noneEnabled}
              onClick={() => onToggleAll(false)}
              className="text-xs font-medium text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-300 disabled:opacity-40 underline"
            >
              Turn all off
            </button>
          </div>
        </div>

        {/* Switches Grid */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {categories.map((category) => {
            const isEnabled = activeCategories.has(category)
            const count = categoryCounts[category] ?? 0

            return (
              <div
                key={category}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition-colors ${
                  isEnabled
                    ? 'border-emerald-200 bg-emerald-50/40 text-gray-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200'
                    : 'border-gray-200 bg-gray-50/70 text-gray-400 dark:border-gray-800 dark:bg-gray-800/30 dark:text-gray-600'
                }`}
              >
                <div className="flex min-w-0 items-center gap-1.5 pr-2">
                  <span className="text-sm shrink-0">{getCategoryIcon(category)}</span>
                  <span className="truncate font-semibold">{category}</span>
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                      isEnabled
                        ? 'bg-emerald-200/80 text-emerald-950 dark:bg-emerald-900/80 dark:text-emerald-200'
                        : 'bg-gray-200 text-gray-500 dark:bg-gray-800 dark:text-gray-500'
                    }`}
                  >
                    {count}
                  </span>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isEnabled}
                  onClick={() => onToggleCategory(category)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    isEnabled ? 'bg-emerald-600' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      isEnabled ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
