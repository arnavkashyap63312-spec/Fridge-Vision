import type { Recipe } from '../api/types'

interface Props {
  recipe: Recipe
  onView: (recipe: Recipe) => void
  onEdit: (recipe: Recipe) => void
  onDelete: (id: string) => void
}

export default function RecipeCard({ recipe, onView, onEdit, onDelete }: Props) {
  const inFridgeCount = recipe.ingredients.filter((i) => i.in_fridge).length
  const totalIngredients = recipe.ingredients.length

  return (
    <li className="flex flex-col justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:border-gray-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-bold text-gray-900 dark:text-gray-100">
              {recipe.title}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
              {recipe.prep_minutes != null && recipe.prep_minutes > 0 && (
                <span className="inline-flex items-center gap-1 rounded bg-gray-100 px-2 py-0.5 font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                  ⏱️ {recipe.prep_minutes} min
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

          <div>
            {recipe.can_make ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Ready to Cook
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:border-amber-700 dark:bg-amber-950/80 dark:text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Missing Ingredients
              </span>
            )}
          </div>
        </div>

        {/* Ingredients status pill bar */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1.5">
            <span>Ingredients in fridge</span>
            <span className="font-semibold text-gray-700 dark:text-gray-300">
              {inFridgeCount} / {totalIngredients}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {recipe.ingredients.slice(0, 4).map((ing, idx) => (
              <span
                key={idx}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium border ${
                  ing.in_fridge
                    ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-gray-200 bg-gray-50 text-gray-500 dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-400'
                }`}
              >
                <span>{ing.in_fridge ? '✓' : '✗'}</span>
                <span>{ing.name}</span>
                {ing.optional && <span className="opacity-60 text-[9px]">(opt)</span>}
              </span>
            ))}
            {totalIngredients > 4 && (
              <span className="inline-flex items-center rounded-md border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] text-gray-500 dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-400">
                +{totalIngredients - 4} more
              </span>
            )}
          </div>
        </div>

        {/* Step count summary */}
        <div className="mt-2.5 text-xs text-gray-500 dark:text-gray-400">
          📝 {recipe.steps.length} step{recipe.steps.length === 1 ? '' : 's'}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-800">
        <button
          type="button"
          onClick={() => onView(recipe)}
          className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
        >
          View Recipe
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(recipe)}
            className="rounded-md border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Are you sure you want to delete "${recipe.title}"?`)) {
                onDelete(recipe.id)
              }
            }}
            className="rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40 transition-colors"
          >
            Delete
          </button>
        </div>
      </div>
    </li>
  )
}
