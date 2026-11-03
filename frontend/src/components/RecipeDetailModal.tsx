import type { Recipe } from '../api/types'

interface Props {
  recipe: Recipe | null
  onClose: () => void
  onEdit: (recipe: Recipe) => void
  onDelete: (id: string) => void
}

export default function RecipeDetailModal({ recipe, onClose, onEdit, onDelete }: Props) {
  if (!recipe) return null

  const missingRequired = recipe.ingredients.filter((i) => !i.in_fridge && !i.optional)

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="relative my-8 w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900 text-gray-900 dark:text-gray-100 max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-800">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4 dark:border-gray-800">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {recipe.title}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              {recipe.prep_minutes != null && recipe.prep_minutes > 0 && (
                <span className="inline-flex items-center gap-1 rounded bg-gray-100 px-2 py-0.5 font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                  ⏱️ {recipe.prep_minutes} minutes
                </span>
              )}
              {recipe.meal_type && (
                <span className="inline-flex items-center rounded bg-blue-50 px-2 py-0.5 font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  {recipe.meal_type}
                </span>
              )}
              {recipe.category && (
                <span className="inline-flex items-center rounded bg-purple-50 px-2 py-0.5 font-medium text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                  {recipe.category}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          >
            ✕
          </button>
        </div>

        {/* Optional Image */}
        {recipe.image_url && recipe.image_url !== 'string' && (
          <div className="mt-4 overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
            <img
              src={recipe.image_url}
              alt={recipe.title}
              className="h-48 w-full object-cover"
              onError={(e) => {
                // hide broken images
                ;(e.currentTarget as HTMLElement).style.display = 'none'
              }}
            />
          </div>
        )}

        {/* Status Banner */}
        <div className="mt-4">
          {recipe.can_make ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900 dark:border-emerald-800/80 dark:bg-emerald-950/40 dark:text-emerald-200 flex items-center gap-2.5">
              <span className="text-base">🎉</span>
              <div>
                <p className="font-bold">You can make this recipe now!</p>
                <p className="text-[11px] opacity-90 mt-0.5">All required ingredients are currently in your fridge.</p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/40 dark:text-amber-200 flex items-start gap-2.5">
              <span className="text-base mt-0.5">⚠️</span>
              <div>
                <p className="font-bold">Missing required ingredients</p>
                <p className="text-[11px] opacity-90 mt-0.5">
                  Missing {missingRequired.length} item{missingRequired.length === 1 ? '' : 's'}: {missingRequired.map((m) => m.name).join(', ')}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Ingredients List */}
        <div className="mt-5">
          <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-2.5 flex items-center gap-2">
            <span>🥗 Ingredients</span>
            <span className="text-xs font-normal text-gray-500 dark:text-gray-400">
              ({recipe.ingredients.length} items)
            </span>
          </h3>
          <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-gray-50/50 dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-800/30">
            {recipe.ingredients.map((ing, i) => (
              <li key={i} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    ing.in_fridge
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                      : 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                  }`}>
                    {ing.in_fridge ? '✓' : '✗'}
                  </span>
                  <span className="font-medium text-gray-900 dark:text-gray-100 truncate">
                    {ing.name}
                  </span>
                  {ing.optional && (
                    <span className="rounded bg-gray-100 px-1.5 py-0.2 text-[10px] text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                      optional
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-gray-600 dark:text-gray-400">
                    {ing.quantity != null && ing.quantity > 0 ? ing.quantity : ''} {ing.unit ?? ''}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      ing.in_fridge
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                    }`}
                  >
                    {ing.in_fridge ? 'In fridge' : 'Missing'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Steps List */}
        <div className="mt-5">
          <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-2.5 flex items-center gap-2">
            <span>📖 Instructions & Steps</span>
            <span className="text-xs font-normal text-gray-500 dark:text-gray-400">
              ({recipe.steps.length} steps)
            </span>
          </h3>
          <ol className="space-y-2">
            {recipe.steps.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-lg border border-gray-100 bg-white p-3 text-xs leading-relaxed text-gray-700 shadow-xs dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-300"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {idx + 1}
                </span>
                <span className="flex-1 mt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Are you sure you want to delete "${recipe.title}"?`)) {
                onDelete(recipe.id)
                onClose()
              }
            }}
            className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40 transition-colors"
          >
            Delete Recipe
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onClose()
                onEdit(recipe)
              }}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors"
            >
              Edit Recipe
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
