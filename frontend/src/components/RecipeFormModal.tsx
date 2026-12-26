import { useState, type FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { useAnimatedExit } from '../hooks/useAnimatedExit'
import type { Recipe, RecipeIngredient, RecipePayload } from '../api/types'
import { Button, inputClassName } from './ui'
import { useSoundEffects } from '../context/useSoundEffects'

interface Props {
  initial?: Recipe | RecipePayload | null
  isOpen: boolean
  onClose: () => void
  onSubmit: (payload: RecipePayload) => Promise<void>
}

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert']
const COMMON_CATEGORIES = [
  'Italian',
  'Mexican',
  'Asian',
  'American',
  'Mediterranean',
  'Salad',
  'Soup',
  'Quick & Easy',
]

export default function RecipeFormModal({ initial, isOpen, onClose, onSubmit }: Props) {
  const { playSound } = useSoundEffects()
  const { closing, dismiss } = useAnimatedExit(onClose, isOpen)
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
    if (initial?.steps && initial.steps.length > 0) return [...initial.steps]
    return ['']
  })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  if (!isOpen) return null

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!title.trim()) {
      setFormError('Please enter a recipe title.')
      playSound('error')
      return
    }

    const cleanIngredients = ingredients
      .map((i) => ({
        ...i,
        name: i.name.trim(),
        unit: i.unit?.trim() || null,
        quantity:
          i.quantity !== null && i.quantity !== undefined && !isNaN(Number(i.quantity))
            ? Number(i.quantity)
            : null,
      }))
      .filter((i) => i.name.length > 0)

    if (cleanIngredients.length === 0) {
      setFormError('Please add at least one ingredient.')
      playSound('error')
      return
    }

    const cleanSteps = steps.map((s) => s.trim()).filter((s) => s.length > 0)
    if (cleanSteps.length === 0) {
      setFormError('Please add at least one preparation step.')
      playSound('error')
      return
    }

    setSaving(true)
    try {
      await onSubmit({
        title: title.trim(),
        prep_minutes: prepMinutes ? parseInt(prepMinutes, 10) : null,
        meal_type: mealType.trim() || null,
        category: category.trim() || null,
        image_url: imageUrl.trim() || null,
        ingredients: cleanIngredients,
        steps: cleanSteps,
      })
      playSound('editSave')
      dismiss()
    } catch (err) {
      setFormError((err as Error).message || 'Failed to save recipe.')
      playSound('error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={`fv-modal-overlay fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/45 p-4 backdrop-blur-xs ${closing ? 'fv-modal-exit pointer-events-none' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) dismiss()
      }}
    >
      <div className="fv-modal-panel relative my-8 w-full max-w-lg rounded-[16px] border border-line bg-surface p-5 text-ink shadow-[var(--shadow-modal)] sm:p-6">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <h2 className="text-lg font-semibold text-navy">
            {isEditing ? 'Edit Recipe' : 'Create Recipe'}
          </h2>
          <button
            type="button"
            onClick={dismiss}
            disabled={saving}
            aria-label="Close modal"
            className="rounded-[10px] p-1.5 text-muted hover:bg-surface-subtle hover:text-ink cursor-pointer disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        {formError && (
          <p className="mt-4 rounded-[12px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs font-medium text-urgent-soft-ink">
            {formError}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">Recipe Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Creamy Garlic Pasta"
              className={inputClassName}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">
                Prep Time (min)
              </label>
              <input
                type="number"
                min="0.001"
                value={prepMinutes}
                onChange={(e) => setPrepMinutes(e.target.value)}
                placeholder="25"
                className={inputClassName}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">Meal Type</label>
              <input
                type="text"
                list="meal-types-list"
                value={mealType}
                onChange={(e) => setMealType(e.target.value)}
                placeholder="Dinner"
                className={inputClassName}
              />
              <datalist id="meal-types-list">
                {MEAL_TYPES.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">Category</label>
              <input
                type="text"
                list="categories-list"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Italian"
                className={inputClassName}
              />
              <datalist id="categories-list">
                {COMMON_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">
                Image URL (optional)
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className={inputClassName}
              />
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold text-navy">Ingredients</label>
              <button
                type="button"
                onClick={() =>
                  setIngredients((prev) => [
                    ...prev,
                    { name: '', quantity: 1, unit: '', optional: false },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-navy hover:underline cursor-pointer"
              >
                <Plus size={13} />
                Add ingredient
              </button>
            </div>

            <div className="space-y-2">
              {ingredients.map((ing, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Ingredient"
                    value={ing.name}
                    onChange={(e) => handleIngredientChange(idx, 'name', e.target.value)}
                    className="min-w-0 flex-1 rounded-[10px] border border-line bg-surface px-2.5 py-2 text-xs text-ink focus:border-navy focus:outline-none"
                  />
                  <input
                    type="number"
                    min="0.001"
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
                    className="w-16 rounded-[10px] border border-line bg-surface px-2 py-2 text-xs text-ink focus:border-navy focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Unit"
                    value={ing.unit ?? ''}
                    onChange={(e) => handleIngredientChange(idx, 'unit', e.target.value)}
                    className="w-16 rounded-[10px] border border-line bg-surface px-2 py-2 text-xs text-ink focus:border-navy focus:outline-none"
                  />
                  <label className="flex shrink-0 items-center gap-1 text-[11px] text-muted select-none">
                    <input
                      type="checkbox"
                      checked={ing.optional ?? false}
                      onChange={(e) => handleIngredientChange(idx, 'optional', e.target.checked)}
                      className="rounded border-line-strong"
                    />
                    Opt
                  </label>
                  {ingredients.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setIngredients((prev) =>
                          prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                        )
                      }
                      className="rounded p-1 text-muted hover:text-urgent cursor-pointer"
                      aria-label="Remove ingredient"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold text-navy">Steps</label>
              <button
                type="button"
                onClick={() => setSteps((prev) => [...prev, ''])}
                className="inline-flex items-center gap-1 text-xs font-medium text-navy hover:underline cursor-pointer"
              >
                <Plus size={13} />
                Add step
              </button>
            </div>

            <div className="space-y-2">
              {steps.map((step, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="mt-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy-soft text-[11px] font-semibold text-navy">
                    {idx + 1}
                  </span>
                  <textarea
                    rows={2}
                    required
                    placeholder={`Step ${idx + 1}…`}
                    value={step}
                    onChange={(e) =>
                      setSteps((prev) => {
                        const copy = [...prev]
                        copy[idx] = e.target.value
                        return copy
                      })
                    }
                    className="flex-1 rounded-[10px] border border-line bg-surface p-2.5 text-xs text-ink focus:border-navy focus:outline-none"
                  />
                  {steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSteps((prev) =>
                          prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                        )
                      }
                      className="mt-2 rounded p-1 text-muted hover:text-urgent cursor-pointer"
                      aria-label="Remove step"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-line pt-4">
            <Button variant="secondary" onClick={dismiss} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" data-sound="none" disabled={saving}>
              {saving ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Recipe'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
