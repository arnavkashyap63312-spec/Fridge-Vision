import type { Recipe } from '../api/types'

interface Props {
  recipe: Recipe
  onView: (recipe: Recipe) => void
  onEdit: (recipe: Recipe) => void
  onDelete: (id: string) => void
}

export default function RecipeCard({ recipe, onView, onEdit, onDelete }: Props) {
  const inFridgeCount    = recipe.ingredients.filter((i) => i.in_fridge).length
  const totalIngredients = recipe.ingredients.length
  const pct              = totalIngredients > 0 ? (inFridgeCount / totalIngredients) * 100 : 0

  return (
    <li className="card-hover animate-duo-slide-up flex flex-col justify-between gap-4 rounded-3xl border border-gray-200/90 bg-white p-5 shadow-xs dark:border-white/8 dark:bg-[#1e2330]">

      {/* ── Top section ───────────────────────────────────────── */}
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-extrabold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
              <span>{recipe.title}</span>
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
              {recipe.prep_minutes != null && recipe.prep_minutes > 0 && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2 py-0.5 font-bold text-gray-700 dark:bg-white/8 dark:text-gray-300">
                  ⏱️ {recipe.prep_minutes} min
                </span>
              )}
              {recipe.meal_type && (
                <span className="inline-flex items-center rounded-lg bg-blue-100/80 px-2 py-0.5 font-bold text-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
                  {recipe.meal_type}
                </span>
              )}
              {recipe.category && recipe.category !== 'string' && (
                <span className="inline-flex items-center rounded-lg bg-purple-100/80 px-2 py-0.5 font-bold text-purple-800 dark:bg-purple-950/70 dark:text-purple-300">
                  {recipe.category}
                </span>
              )}
            </div>
          </div>

          {/* Duolingo Ready / Missing badge with animated glow */}
          <div className="shrink-0">
            {recipe.can_make ? (
              <span className="animate-badge-bounce inline-flex items-center gap-1.5 rounded-full border border-emerald-400 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-800 shadow-xs glow-emerald dark:border-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                ✨ Ready to Cook
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:border-amber-700 dark:bg-amber-950/80 dark:text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Missing Items
              </span>
            )}
          </div>
        </div>

        {/* ── Candy Gloss Progress bar ──────────────────────────── */}
        <div className="mt-3.5">
          <div className="mb-1.5 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span className="font-medium">Fridge match</span>
            <span className="font-extrabold text-gray-800 dark:text-gray-200">
              {inFridgeCount} / {totalIngredients} ({Math.round(pct)}%)
            </span>
          </div>

          {/* Candy Gleam Fill Track */}
          <div className="candy-bar-track h-2.5 w-full">
            <div
              className="candy-bar-fill"
              style={{ width: `${Math.max(pct, inFridgeCount > 0 ? 8 : 0)}%` }}
            />
          </div>
        </div>

        {/* ── Bouncy Ingredient pills ──────────────────────────── */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {recipe.ingredients.slice(0, 4).map((ing, idx) => (
            <span
              key={idx}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold border transition-all duration-150 hover:scale-105 ${
                ing.in_fridge
                  ? 'border-emerald-300 bg-emerald-50/90 text-emerald-900 shadow-xs dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                  : 'border-gray-200 bg-gray-50 text-gray-500 dark:border-white/8 dark:bg-white/4 dark:text-gray-400'
              }`}
            >
              <span className="font-black text-xs">{ing.in_fridge ? '✓' : '✗'}</span>
              <span>{ing.name}</span>
              {ing.optional && <span className="opacity-60 text-[9px] font-normal">(opt)</span>}
            </span>
          ))}
          {totalIngredients > 4 && (
            <span className="inline-flex items-center rounded-xl border border-gray-200 bg-gray-50 px-2 py-1 text-[11px] font-semibold text-gray-500 dark:border-white/8 dark:bg-white/4 dark:text-gray-400">
              +{totalIngredients - 4} more
            </span>
          )}
        </div>

        {/* Step count */}
        <div className="mt-2.5 text-xs text-gray-400 dark:text-gray-500 font-medium">
          📝 {recipe.steps.length} step{recipe.steps.length === 1 ? '' : 's'}
        </div>
      </div>

      {/* ── Footer actions with Duolingo 3D Tactile Buttons ───── */}
      <div className="flex items-center justify-between border-t border-gray-100/90 pt-3.5 dark:border-white/6">
        <button
          type="button"
          onClick={() => onView(recipe)}
          className="duo-btn-emerald px-4 py-2 text-xs cursor-pointer flex items-center gap-1.5"
        >
          <span>View Recipe</span>
          <span>→</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(recipe)}
            className="duo-btn-neutral px-3 py-1.5 text-xs cursor-pointer"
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
            className="duo-btn-red px-3 py-1.5 text-xs cursor-pointer"
          >
            Delete
          </button>
        </div>
      </div>
    </li>
  )
}
