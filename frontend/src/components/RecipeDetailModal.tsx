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
      className="fixed inset-0 z-50 flex items-start justify-center p-4 bg-black/65 backdrop-blur-md overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="animate-jelly-pop relative my-8 sm:my-12 w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl dark:bg-[#1e2330] text-gray-900 dark:text-gray-100 border border-gray-200/90 dark:border-white/10 max-h-[90vh] overflow-y-auto">

        {/* ── Header ───────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 dark:border-white/6 pb-4">
          <div>
            <h2 className="text-xl font-black text-gray-900 dark:text-white flex items-center gap-2">
              <span>{recipe.title}</span>
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
              {recipe.prep_minutes != null && recipe.prep_minutes > 0 && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-0.5 font-bold text-gray-700 dark:bg-white/8 dark:text-gray-300">
                  ⏱️ {recipe.prep_minutes} minutes
                </span>
              )}
              {recipe.meal_type && (
                <span className="inline-flex items-center rounded-lg bg-blue-100/80 px-2.5 py-0.5 font-bold text-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
                  {recipe.meal_type}
                </span>
              )}
              {recipe.category && recipe.category !== 'string' && (
                <span className="inline-flex items-center rounded-lg bg-purple-100/80 px-2.5 py-0.5 font-bold text-purple-800 dark:bg-purple-950/70 dark:text-purple-300">
                  {recipe.category}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-400 hover:bg-gray-200 hover:text-gray-700 dark:bg-white/6 dark:hover:bg-white/12 dark:text-gray-300 transition-all cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* ── Optional Image ───────────────────────────────────── */}
        {recipe.image_url && recipe.image_url !== 'string' && (
          <div className="mt-4 overflow-hidden rounded-2xl border border-gray-200 dark:border-white/8">
            <img
              src={recipe.image_url}
              alt={recipe.title}
              className="h-48 w-full object-cover"
              onError={(e) => { (e.currentTarget as HTMLElement).style.display = 'none' }}
            />
          </div>
        )}

        {/* ── Status Banner (Duolingo Style) ───────────────────── */}
        <div className="mt-4">
          {recipe.can_make ? (
            <div className="animate-tada rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4 text-xs text-emerald-950 dark:border-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-200 flex items-center gap-3 shadow-xs">
              <span className="text-3xl animate-bounce">🎉</span>
              <div>
                <p className="font-black text-sm text-emerald-900 dark:text-emerald-200">
                  You can cook this right now!
                </p>
                <p className="text-[11px] font-medium opacity-90 mt-0.5">
                  All required ingredients are chilling in your fridge.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200 flex items-start gap-3">
              <span className="text-2xl mt-0.5">🛒</span>
              <div>
                <p className="font-extrabold text-sm text-amber-900 dark:text-amber-200">
                  Missing required ingredients
                </p>
                <p className="text-[11px] font-medium opacity-90 mt-0.5">
                  Missing {missingRequired.length} item{missingRequired.length === 1 ? '' : 's'}:{' '}
                  <strong className="font-bold">{missingRequired.map((m) => m.name).join(', ')}</strong>
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ── Ingredients List ─────────────────────────────────── */}
        <div className="mt-5">
          <h3 className="text-sm font-black text-gray-900 dark:text-gray-100 mb-2.5 flex items-center gap-2">
            <span>🥗 Ingredients</span>
            <span className="text-xs font-bold text-gray-400 dark:text-gray-500">
              ({recipe.ingredients.length})
            </span>
          </h3>
          <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200/90 bg-gray-50/50 dark:divide-white/6 dark:border-white/8 dark:bg-white/3 overflow-hidden">
            {recipe.ingredients.map((ing, i) => (
              <li key={i} className="flex items-center justify-between px-3.5 py-2.5 text-xs transition-colors hover:bg-white/80 dark:hover:bg-white/5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black shadow-2xs ${
                    ing.in_fridge
                      ? 'bg-emerald-500 text-white'
                      : 'bg-gray-200 text-gray-500 dark:bg-white/10 dark:text-gray-400'
                  }`}>
                    {ing.in_fridge ? '✓' : '✗'}
                  </span>
                  <span className="font-bold text-gray-900 dark:text-gray-100 truncate">
                    {ing.name}
                  </span>
                  {ing.optional && (
                    <span className="rounded-md bg-gray-200/70 px-1.5 py-0.2 text-[10px] font-semibold text-gray-600 dark:bg-white/8 dark:text-gray-400">
                      optional
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-gray-500 dark:text-gray-400 font-semibold">
                    {ing.quantity != null && ing.quantity > 0 ? ing.quantity : ''} {ing.unit ?? ''}
                  </span>
                  <span
                    className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold ${
                      ing.in_fridge
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                    }`}
                  >
                    {ing.in_fridge ? 'In fridge' : 'Missing'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* ── Steps List ───────────────────────────────────────── */}
        <div className="mt-5">
          <h3 className="text-sm font-black text-gray-900 dark:text-gray-100 mb-2.5 flex items-center gap-2">
            <span>📖 Instructions &amp; Steps</span>
            <span className="text-xs font-bold text-gray-400 dark:text-gray-500">
              ({recipe.steps.length})
            </span>
          </h3>
          <ol className="space-y-2.5">
            {recipe.steps.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-2xl border border-gray-100/90 bg-white p-3.5 text-xs leading-relaxed text-gray-700 shadow-xs dark:border-white/6 dark:bg-white/4 dark:text-gray-300"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-xs font-black text-white shadow-xs">
                  {idx + 1}
                </span>
                <span className="flex-1 mt-0.5 font-medium">{step}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* ── Footer Actions with Duolingo 3D Tactile Buttons ───── */}
        <div className="mt-6 flex items-center justify-between border-t border-gray-100/90 pt-4 dark:border-white/6">
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Are you sure you want to delete "${recipe.title}"?`)) {
                onDelete(recipe.id)
                onClose()
              }
            }}
            className="duo-btn-red px-3 py-1.5 text-xs cursor-pointer"
          >
            Delete Recipe
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => { onClose(); onEdit(recipe) }}
              className="duo-btn-neutral px-3.5 py-1.5 text-xs cursor-pointer"
            >
              Edit Recipe
            </button>
            <button
              type="button"
              onClick={onClose}
              className="duo-btn-emerald px-4 py-1.5 text-xs cursor-pointer"
            >
              Done!
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
