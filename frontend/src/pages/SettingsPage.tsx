import { useSettings } from '../context/useSettings'

export default function SettingsPage() {
  const {
    darkMode,
    toggleDarkMode,
    sortByCategory,
    toggleSortByCategory,
  } = useSettings()

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <span>⚙️ Settings & Preferences</span>
        </h2>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Manage your theme, display modes, and category organization preferences.
        </p>

        <div className="mt-6 divide-y divide-gray-100 dark:divide-gray-800">
          {/* Preference 1: Dark Mode */}
          <div className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="pr-4">
              <div className="flex items-center gap-2">
                <span className="text-base">{darkMode ? '🌙' : '☀️'}</span>
                <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  Dark Mode
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    darkMode
                      ? 'bg-purple-900/60 text-purple-200 border border-purple-700/60'
                      : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  {darkMode ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                Switches the entire interface to dark mode. In dark mode, expiration categories adapt to
                <strong>dark purple</strong> (≤ 10 days), <strong>light blue</strong> (10–20 days), and a <strong>shade of green</strong> (&gt; 20 days).
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={darkMode}
              onClick={toggleDarkMode}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                darkMode ? 'bg-purple-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                  darkMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Color Scheme Explanation Badge */}
          <div className="py-3 px-3.5 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 text-xs">
            <span className="font-semibold text-gray-700 dark:text-gray-300 block mb-1.5">
              Active Expiration Color Palette:
            </span>
            {darkMode ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="flex items-center gap-2 rounded bg-purple-950/60 border border-purple-800/80 px-2.5 py-1 text-purple-300 font-medium">
                  <span className="h-2.5 w-2.5 rounded-full bg-purple-400" />
                  <span>≤ 10 Days: Dark Purple</span>
                </div>
                <div className="flex items-center gap-2 rounded bg-sky-950/60 border border-sky-800/80 px-2.5 py-1 text-sky-300 font-medium">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                  <span>10–20 Days: Light Blue</span>
                </div>
                <div className="flex items-center gap-2 rounded bg-emerald-950/60 border border-emerald-800/80 px-2.5 py-1 text-emerald-300 font-medium">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span>&gt; 20 Days: Shade of Green</span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="flex items-center gap-2 rounded bg-red-50 border border-red-200 px-2.5 py-1 text-red-800 font-medium">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
                  <span>≤ 10 Days: Red</span>
                </div>
                <div className="flex items-center gap-2 rounded bg-amber-50 border border-amber-200 px-2.5 py-1 text-amber-800 font-medium">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  <span>10–20 Days: Yellow</span>
                </div>
                <div className="flex items-center gap-2 rounded bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-emerald-800 font-medium">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <span>&gt; 20 Days: Green</span>
                </div>
              </div>
            )}
          </div>

          {/* Preference 2: Sort by Category */}
          <div className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="pr-4">
              <div className="flex items-center gap-2">
                <span className="text-base">🏷️</span>
                <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  Sort by Category
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    sortByCategory
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border border-gray-200 dark:border-gray-700'
                  }`}
                >
                  {sortByCategory ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                When enabled, items in the inventory are automatically grouped into their respective food categories
                (Dairy, Produce, Meat, Bakery, Pantry, Beverage, etc.).
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={sortByCategory}
              onClick={toggleSortByCategory}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                sortByCategory ? 'bg-emerald-600' : 'bg-gray-300 dark:bg-gray-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                  sortByCategory ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
