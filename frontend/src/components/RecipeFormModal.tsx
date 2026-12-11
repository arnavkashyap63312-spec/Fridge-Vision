import { useState, type FormEvent } from 'react'
import type { Recipe, RecipeIngredient, RecipePayload } from '../api/types'

interface Props {
  initial?: Recipe | RecipePayload | null
  isOpen: boolean
  onClose: () => void
  onSubmit: (payload: RecipePayload) => Promise<void>
}

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert']
const COMMON_CATEGORIES = ['Italian', 'Mexican', 'Asian', 'American', 'Mediterranean', 'Salad', 'Soup', 'Quick & Easy']

export default function RecipeFormModal({ initial, isOpen, onClose, onSubmit }: Props) {
  const isEditing = Boolean(initial && 'id' in initial && initial.id)
  const [title, setTitle] = useState(initial?.title ?? '')
  const [prepMinutes, setPrepMinutes] = useState<string>(
    initial?.prep_minutes ? String(initial.prep_minutes) : ''
  )
  const [mealType, setMealType] = useState(initial?.meal_type ?? 'Dinner')
  const [category, setCategory] = useState(initial?.category ?? 'General')
  const [imageUrl, setImageUrl] = useState(initial?.image_url ?? '')
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>(() => {
    if (initial?.ingredients && initial.ingredients.length > 0) {
      return initial.ingredients.map((i) => ({
        name: i.name,
        quantity: i.quantity,
        unit: i.unit,
        optional: i.optional ?? false,
      }))
    }
    return [{ name: '', quantity: 1, unit: 'pcs', optional: false }]
  })
  const [steps, setSteps] = useState<string[]>(() => {
    if (initial?.steps && initial.steps.length > 0) {
      return [...initial.steps]
    }
    return ['']
  })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  if (!isOpen) return null

  // Ingredient handlers
  const handleIngredientChange = (
    index: number,
    field: keyof RecipeIngredient,
    value: string | number | boolean | null
  ) => {
    setIngredients((prev) => {
      const copy = [...prev]
      copy[index] = { ...copy[index], [field]: value }
      return copy
    })
  }

  const addIngredient = () => {
    setIngredients((prev) => [...prev, { name: '', quantity: 1, unit: '', optional: false }])
  }

  const removeIngredient = (index: number) => {
    setIngredients((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev))
  }

  // Step handlers
  const handleStepChange = (index: number, val: string) => {
    setSteps((prev) => {
      const copy = [...prev]
      copy[index] = val
      return copy
    })
  }

  const addStep = () => {
    setSteps((prev) => [...prev, ''])
  }

  const removeStep = (index: number) => {
    setSteps((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!title.trim()) {
      setFormError('Please enter a recipe title.')
      return
    }

    const cleanIngredients = ingredients
      .map((i) => ({
        ...i,
        name: i.name.trim(),
        unit: i.unit?.trim() || null,
        quantity: i.quantity !== null && i.quantity !== undefined && !isNaN(Number(i.quantity)) ? Number(i.quantity) : null,
      }))
      .filter((i) => i.name.length > 0)

    if (cleanIngredients.length === 0) {
      setFormError('Please add at least one ingredient with a name.')
      return
    }

    const cleanSteps = steps.map((s) => s.trim()).filter((s) => s.length > 0)
    if (cleanSteps.length === 0) {
      setFormError('Please add at least one preparation step.')
      return
    }

    const payload: RecipePayload = {
      title: title.trim(),
      prep_minutes: prepMinutes ? parseInt(prepMinutes, 10) : null,
      meal_type: mealType.trim() || null,
      category: category.trim() || null,
      image_url: imageUrl.trim() || null,
      ingredients: cleanIngredients,
      steps: cleanSteps,
    }

    setSaving(true)
    try {
      await onSubmit(payload)
      onClose()
    } catch (err) {
      setFormError((err as Error).message || 'Failed to save recipe.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose()
      }}
    >
      <div className="animate-jelly-pop relative my-8 w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl dark:bg-[#1e2330] text-gray-900 dark:text-gray-100 max-h-[90vh] overflow-y-auto border border-gray-200/90 dark:border-white/10">
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-white/6 pb-4">
          <h2 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
            <span>{isEditing ? '✏️ Edit Recipe' : '🍳 Create Recipe'}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-400 hover:bg-gray-200 hover:text-gray-700 dark:bg-white/6 dark:hover:bg-white/12 dark:text-gray-300 transition-all cursor-pointer disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        {formError && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Recipe Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Creamy Garlic Pasta"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          {/* Prep Time & Meal Type */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Prep Time (minutes)
              </label>
              <input
                type="number"
                min="0"
                value={prepMinutes}
                onChange={(e) => setPrepMinutes(e.target.value)}
                placeholder="e.g. 25"
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Meal Type
              </label>
              <input
                type="text"
                list="meal-types-list"
                value={mealType}
                onChange={(e) => setMealType(e.target.value)}
                placeholder="Dinner"
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
              <datalist id="meal-types-list">
                {MEAL_TYPES.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Category & Image URL */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Category / Cuisine
              </label>
              <input
                type="text"
                list="categories-list"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Italian"
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
              <datalist id="categories-list">
                {COMMON_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Image URL (optional)
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
          </div>

          {/* Dynamic Ingredients Section */}
          <div className="border-t border-gray-100 pt-3 dark:border-gray-800">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-gray-800 dark:text-gray-200">
                Ingredients *
              </label>
              <button
                type="button"
                onClick={addIngredient}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
              >
                + Add Ingredient
              </button>
            </div>

            <div className="space-y-2">
              {ingredients.map((ing, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Ingredient name (e.g. Eggs)"
                    value={ing.name}
                    onChange={(e) => handleIngredientChange(idx, 'name', e.target.value)}
                    className="flex-1 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-900 focus:border-emerald-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  />
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="Qty"
                    value={ing.quantity ?? ''}
                    onChange={(e) =>
                      handleIngredientChange(
                        idx,
                        'quantity',
                        e.target.value === '' ? null : parseFloat(e.target.value)
                      )
                    }
                    className="w-16 rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-900 focus:border-emerald-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  />
                  <input
                    type="text"
                    placeholder="Unit"
                    value={ing.unit ?? ''}
                    onChange={(e) => handleIngredientChange(idx, 'unit', e.target.value)}
                    className="w-16 rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-900 focus:border-emerald-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  />
                  <label className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400 select-none">
                    <input
                      type="checkbox"
                      checked={ing.optional ?? false}
                      onChange={(e) => handleIngredientChange(idx, 'optional', e.target.checked)}
                      className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    Opt
                  </label>
                  {ingredients.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeIngredient(idx)}
                      className="rounded p-1 text-gray-400 hover:text-red-500 dark:hover:text-red-400"
                      title="Remove ingredient"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Dynamic Steps Section */}
          <div className="border-t border-gray-100 pt-3 dark:border-gray-800">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-gray-800 dark:text-gray-200">
                Steps & Instructions *
              </label>
              <button
                type="button"
                onClick={addStep}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
              >
                + Add Step
              </button>
            </div>

            <div className="space-y-2">
              {steps.map((step, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-[11px] font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-400 mt-1">
                    {idx + 1}
                  </span>
                  <textarea
                    rows={2}
                    required
                    placeholder={`Step ${idx + 1} instructions...`}
                    value={step}
                    onChange={(e) => handleStepChange(idx, e.target.value)}
                    className="flex-1 rounded-md border border-gray-300 bg-white p-2 text-xs text-gray-900 focus:border-emerald-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  />
                  {steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeStep(idx)}
                      className="rounded p-1 text-gray-400 hover:text-red-500 dark:hover:text-red-400 mt-1"
                      title="Remove step"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 dark:border-white/6 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="duo-btn-neutral px-4 py-2 text-xs cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="duo-btn-emerald px-5 py-2 text-xs cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Recipe'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
