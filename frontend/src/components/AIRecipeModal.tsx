import { useState, type FormEvent } from 'react'
import { generateRecipes } from '../api/client'
import type { GeneratedRecipe, RecipePayload } from '../api/types'

interface Props {
  isOpen: boolean
  onClose: () => void
  onSaveRecipe: (payload: RecipePayload) => Promise<void>
  onEditBeforeSave: (draft: RecipePayload) => void
}

const MEAL_OPTIONS = ['Any', 'Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert']
const DIETARY_OPTIONS = [
  'Vegetarian',
  'Vegan',
  'Gluten-Free',
  'Dairy-Free',
  'Keto',
  'High-Protein',
  'Nut-Free',
]

export default function AIRecipeModal({
  isOpen,
  onClose,
  onSaveRecipe,
  onEditBeforeSave,
}: Props) {
  const [userRequest, setUserRequest] = useState('')
  const [mealType, setMealType] = useState('Any')
  const [dietaryFilters, setDietaryFilters] = useState<string[]>([])
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<GeneratedRecipe[] | null>(null)
  const [savedIndices, setSavedIndices] = useState<number[]>([])
  const [savingIndex, setSavingIndex] = useState<number | null>(null)
  const [expandedIndices, setExpandedIndices] = useState<number[]>([0])

  if (!isOpen) return null

  const toggleDietary = (filter: string) => {
    setDietaryFilters((prev) =>
      prev.includes(filter) ? prev.filter((f) => f !== filter) : [...prev, filter]
    )
  }

  const toggleExpanded = (idx: number) => {
    setExpandedIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    )
  }

  const runGeneration = async () => {
    setGenerating(true)
    setError(null)
    try {
      const results = await generateRecipes({
        user_request: userRequest.trim() || null,
        meal_type: mealType === 'Any' ? null : mealType.toLowerCase(),
        dietary_filters: dietaryFilters.map((d) => d.toLowerCase()),
      })
      setSuggestions(results)
      setSavedIndices([])
      setExpandedIndices(results.length > 0 ? [0] : [])
    } catch (err) {
      setError((err as Error).message || 'Failed to generate recipes.')
    } finally {
      setGenerating(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    await runGeneration()
  }

  const handleSave = async (recipe: GeneratedRecipe, index: number) => {
    setSavingIndex(index)
    setError(null)
    try {
      await onSaveRecipe({
        title: recipe.title,
        steps: recipe.steps,
        prep_minutes: recipe.prep_minutes ?? null,
        meal_type: recipe.meal_type ?? null,
        category: recipe.category ?? null,
        ingredients: recipe.ingredients,
        image_url: null,
      })
      setSavedIndices((prev) => (prev.includes(index) ? prev : [...prev, index]))
    } catch (err) {
      setError((err as Error).message || 'Failed to save recipe.')
    } finally {
      setSavingIndex(null)
    }
  }

  const handleEdit = (recipe: GeneratedRecipe) => {
    onEditBeforeSave({
      title: recipe.title,
      steps: recipe.steps,
      prep_minutes: recipe.prep_minutes ?? null,
      meal_type: recipe.meal_type ?? null,
      category: recipe.category ?? null,
      ingredients: recipe.ingredients,
      image_url: null,
    })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Generate recipes with AI"
      className="fixed inset-0 z-50 flex items-start justify-center p-4 bg-black/65 backdrop-blur-md overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !generating && savingIndex === null) onClose()
      }}
    >
      <div className="animate-jelly-pop relative my-6 sm:my-10 w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl dark:bg-[#1e2330] text-gray-900 dark:text-gray-100 max-h-[90vh] overflow-y-auto border border-gray-200/90 dark:border-white/10">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 dark:border-white/6 pb-4">
          <div>
            <h2 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
              <span>✨ AI Recipe Chef</span>
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {suggestions
                ? `Here are ${suggestions.length} recipe ideas made from your current fridge.`
                : 'Generate 3 custom recipes tailored to what is currently in your fridge.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={generating || savingIndex !== null}
            aria-label="Close AI recipe modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-400 hover:bg-gray-200 hover:text-gray-700 dark:bg-white/6 dark:hover:bg-white/12 dark:text-gray-300 transition-all cursor-pointer disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-2xl border border-red-300 bg-red-100 p-3.5 text-xs font-bold text-red-800 dark:border-red-800 dark:bg-red-950/80 dark:text-red-300">
            ⚠️ {error}
          </div>
        )}

        {/* Prompt Form */}
        {!suggestions ? (
          <form onSubmit={handleSubmit} className="mt-4 space-y-5">
            <div>
              <label
                htmlFor="ai-user-request"
                className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5"
              >
                What are you craving? (optional)
              </label>
              <textarea
                id="ai-user-request"
                rows={2}
                value={userRequest}
                onChange={(e) => setUserRequest(e.target.value)}
                disabled={generating}
                placeholder="e.g., something quick under 20 minutes, cozy comfort food, high protein..."
                className="w-full rounded-2xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 text-xs font-medium text-gray-900 placeholder:text-gray-400 focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-gray-500 dark:focus:bg-white/8 transition-all"
              />
            </div>

            <div>
              <span className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-2">
                Meal Type
              </span>
              <div className="flex flex-wrap gap-2">
                {MEAL_OPTIONS.map((option) => {
                  const selected = mealType === option
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={generating}
                      onClick={() => setMealType(option)}
                      className={`px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                        selected
                          ? 'duo-btn-purple'
                          : 'duo-btn-neutral text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-2">
                Dietary Preferences (optional)
              </span>
              <div className="flex flex-wrap gap-2">
                {DIETARY_OPTIONS.map((filter) => {
                  const selected = dietaryFilters.includes(filter)
                  return (
                    <button
                      key={filter}
                      type="button"
                      disabled={generating}
                      onClick={() => toggleDietary(filter)}
                      className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
                        selected
                          ? 'duo-btn-emerald'
                          : 'duo-btn-neutral text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {selected ? `✓ ${filter}` : filter}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 dark:border-white/6 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={generating}
                className="duo-btn-neutral px-4 py-2 text-xs cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={generating}
                className="duo-btn-purple px-5 py-2.5 text-xs cursor-pointer disabled:opacity-60 flex items-center gap-2"
              >
                {generating ? (
                  <>
                    <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    <span>Cooking up ideas…</span>
                  </>
                ) : (
                  <span>✨ Generate 3 Recipes</span>
                )}
              </button>
            </div>
          </form>
        ) : (
          /* Generated Suggestions List */
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={generating}
                onClick={() => {
                  setSuggestions(null)
                  setError(null)
                }}
                className="duo-btn-neutral px-3 py-1.5 text-xs cursor-pointer disabled:opacity-50"
              >
                ← Adjust Preferences
              </button>
              <button
                type="button"
                disabled={generating}
                onClick={runGeneration}
                className="duo-btn-purple px-3.5 py-1.5 text-xs cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
              >
                {generating ? (
                  <>
                    <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    <span>Regenerating…</span>
                  </>
                ) : (
                  <span>🔄 Regenerate</span>
                )}
              </button>
            </div>

            <ul className="space-y-4">
              {suggestions.map((recipe, idx) => {
                const isSaved = savedIndices.includes(idx)
                const isSaving = savingIndex === idx
                const isExpanded = expandedIndices.includes(idx)

                return (
                  <li
                    key={`${recipe.title}-${idx}`}
                    className="animate-duo-slide-up rounded-2xl border border-gray-200/90 bg-gray-50/60 p-4 dark:border-white/10 dark:bg-white/4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-black text-gray-900 dark:text-white">
                          {recipe.title}
                        </h3>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                          {recipe.prep_minutes != null && recipe.prep_minutes > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 font-bold text-gray-700 border border-gray-200/80 dark:bg-white/8 dark:border-white/10 dark:text-gray-300">
                              ⏱️ {recipe.prep_minutes} min
                            </span>
                          )}
                          {recipe.meal_type && (
                            <span className="inline-flex items-center rounded-lg bg-blue-100/80 px-2 py-0.5 font-bold text-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
                              {recipe.meal_type}
                            </span>
                          )}
                          {recipe.category && (
                            <span className="inline-flex items-center rounded-lg bg-purple-100/80 px-2 py-0.5 font-bold text-purple-800 dark:bg-purple-950/70 dark:text-purple-300">
                              {recipe.category}
                            </span>
                          )}
                        </div>
                      </div>

                      {isSaved && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400 bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800 dark:border-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
                          ✓ Saved
                        </span>
                      )}
                    </div>

                    {/* Ingredients */}
                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-1.5">
                        Ingredients ({recipe.ingredients.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {recipe.ingredients.map((ing, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-bold text-gray-800 dark:border-white/10 dark:bg-white/6 dark:text-gray-200"
                          >
                            <span>{ing.name}</span>
                            {(ing.quantity != null || ing.unit) && (
                              <span className="font-normal text-gray-500 dark:text-gray-400">
                                ({ing.quantity != null ? ing.quantity : ''}{ing.quantity != null && ing.unit ? ' ' : ''}{ing.unit ?? ''})
                              </span>
                            )}
                            {ing.optional && (
                              <span className="text-[9px] font-semibold text-gray-400">opt</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Collapsible Steps */}
                    <div>
                      <button
                        type="button"
                        onClick={() => toggleExpanded(idx)}
                        className="text-xs font-extrabold text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 cursor-pointer flex items-center gap-1"
                      >
                        <span>{isExpanded ? '▾' : '▸'}</span>
                        <span>
                          {isExpanded ? 'Hide' : 'Show'} Instructions ({recipe.steps.length} steps)
                        </span>
                      </button>

                      {isExpanded && (
                        <ol className="mt-2 space-y-1.5">
                          {recipe.steps.map((step, stepIdx) => (
                            <li
                              key={stepIdx}
                              className="flex items-start gap-2.5 rounded-xl bg-white p-2.5 text-xs text-gray-700 border border-gray-100 dark:bg-white/5 dark:border-white/6 dark:text-gray-300"
                            >
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-purple-500 text-[10px] font-black text-white">
                                {stepIdx + 1}
                              </span>
                              <span className="leading-relaxed">{step}</span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-gray-200/70 dark:border-white/6">
                      <button
                        type="button"
                        disabled={isSaving || generating}
                        onClick={() => handleEdit(recipe)}
                        className="duo-btn-neutral px-3 py-1.5 text-xs cursor-pointer disabled:opacity-50"
                      >
                        ✏️ Edit &amp; Save
                      </button>
                      <button
                        type="button"
                        disabled={isSaved || isSaving || generating}
                        onClick={() => handleSave(recipe, idx)}
                        className="duo-btn-emerald px-4 py-1.5 text-xs cursor-pointer disabled:opacity-55 disabled:cursor-default"
                      >
                        {isSaving ? 'Saving…' : isSaved ? '✓ Saved to Recipes' : '💾 Save Recipe'}
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>

            <div className="flex justify-end border-t border-gray-100 dark:border-white/6 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="duo-btn-neutral px-4 py-2 text-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
