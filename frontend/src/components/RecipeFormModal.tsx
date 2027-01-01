import { useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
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

// Canonical values stored in the recipe payload; labels are localized for display.
const MEAL_TYPES = [
  { value: 'Breakfast', labelKey: 'recipeForm.mealBreakfast' },
  { value: 'Lunch', labelKey: 'recipeForm.mealLunch' },
  { value: 'Dinner', labelKey: 'recipeForm.mealDinner' },
  { value: 'Snack', labelKey: 'recipeForm.mealSnack' },
  { value: 'Dessert', labelKey: 'recipeForm.mealDessert' },
] as const

const DEFAULT_CATEGORY = { value: 'General', labelKey: 'recipeForm.categoryGeneral' } as const

const CATEGORY_OPTIONS = [
  DEFAULT_CATEGORY,
  { value: 'Italian', labelKey: 'recipeForm.categoryItalian' },
  { value: 'Mexican', labelKey: 'recipeForm.categoryMexican' },
  { value: 'Asian', labelKey: 'recipeForm.categoryAsian' },
  { value: 'American', labelKey: 'recipeForm.categoryAmerican' },
  { value: 'Mediterranean', labelKey: 'recipeForm.categoryMediterranean' },
  { value: 'Salad', labelKey: 'recipeForm.categorySalad' },
  { value: 'Soup', labelKey: 'recipeForm.categorySoup' },
  { value: 'Quick & Easy', labelKey: 'recipeForm.categoryQuickEasy' },
] as const

// Canonical payload default (stored as-is).
const DEFAULT_MEAL_TYPE = 'Dinner'

export default function RecipeFormModal({ initial, isOpen, onClose, onSubmit }: Props) {
  const { t } = useTranslation()
  const { playSound } = useSoundEffects()
  const { closing, dismiss } = useAnimatedExit(onClose, isOpen)
  const isEditing = Boolean(initial && 'id' in initial && initial.id)
  const [title, setTitle] = useState(initial?.title ?? '')
  const [prepMinutes, setPrepMinutes] = useState<string>(
    initial?.prep_minutes ? String(initial.prep_minutes) : ''
  )
  const [mealType, setMealType] = useState(initial?.meal_type ?? DEFAULT_MEAL_TYPE)
  const [category, setCategory] = useState(initial?.category ?? DEFAULT_CATEGORY.value)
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

  const mealTypeKey = MEAL_TYPES.find(
    (option) => option.value.toLowerCase() === mealType.trim().toLowerCase(),
  )?.labelKey
  const mealTypeDisplay = mealTypeKey ? t(mealTypeKey) : mealType

  const categoryKey = CATEGORY_OPTIONS.find(
    (option) => option.value.toLowerCase() === category.trim().toLowerCase(),
  )?.labelKey
  const categoryDisplay = categoryKey ? t(categoryKey) : category

  const handleMealTypeChange = (raw: string) => {
    const trimmed = raw.trim().toLowerCase()
    const match =
      MEAL_TYPES.find((option) => option.value.toLowerCase() === trimmed) ??
      MEAL_TYPES.find((option) => t(option.labelKey).toLowerCase() === trimmed)
    setMealType(match?.value ?? raw)
  }

  const handleCategoryChange = (raw: string) => {
    const trimmed = raw.trim().toLowerCase()
    const match =
      CATEGORY_OPTIONS.find((option) => option.value.toLowerCase() === trimmed) ??
      CATEGORY_OPTIONS.find((option) => t(option.labelKey).toLowerCase() === trimmed)
    setCategory(match?.value ?? raw)
  }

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
      setFormError(t('recipeForm.errorTitle'))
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
      setFormError(t('recipeForm.errorIngredient'))
      playSound('error')
      return
    }

    const cleanSteps = steps.map((s) => s.trim()).filter((s) => s.length > 0)
    if (cleanSteps.length === 0) {
      setFormError(t('recipeForm.errorStep'))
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
      setFormError((err as Error).message || t('recipeForm.saveError'))
      playSound('error')
    } finally {
      setSaving(false)
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className={`fv-modal-overlay fv-sheet-overlay fv-safe-pad fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/45 backdrop-blur-xs ${closing ? 'fv-modal-exit pointer-events-none' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) dismiss()
      }}
    >
      <div className="fv-modal-panel fv-sheet-panel relative my-8 w-full max-w-lg rounded-[16px] border border-line bg-surface p-5 text-ink shadow-[var(--shadow-modal)] sm:p-6">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <h2 className="text-lg font-semibold text-navy">
            {isEditing ? t('recipeForm.editTitle') : t('recipeForm.createTitle')}
          </h2>
          <button
            type="button"
            onClick={dismiss}
            disabled={saving}
            aria-label={t('recipeForm.closeAria')}
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-muted hover:bg-surface-subtle hover:text-ink disabled:opacity-50"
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
            <label className="mb-1.5 block text-xs font-medium text-muted">{t('recipeForm.titleLabel')}</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('recipeForm.titlePlaceholder')}
              className={inputClassName}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">
                {t('recipeForm.prepTimeLabel')}
              </label>
              <input
                type="number"
                min="0.001"
                value={prepMinutes}
                onChange={(e) => setPrepMinutes(e.target.value)}
                placeholder={t('recipeForm.prepTimePlaceholder')}
                className={inputClassName}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">{t('recipeForm.mealTypeLabel')}</label>
              <input
                type="text"
                list="meal-types-list"
                value={mealTypeDisplay}
                onChange={(e) => handleMealTypeChange(e.target.value)}
                placeholder={t('recipeForm.mealDinner')}
                className={inputClassName}
              />
              <datalist id="meal-types-list">
                {MEAL_TYPES.map((option) => (
                  <option key={option.value} value={option.value} label={t(option.labelKey)} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">{t('recipeForm.categoryLabel')}</label>
              <input
                type="text"
                list="categories-list"
                value={categoryDisplay}
                onChange={(e) => handleCategoryChange(e.target.value)}
                placeholder={t('recipeForm.categoryPlaceholder')}
                className={inputClassName}
              />
              <datalist id="categories-list">
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value} label={t(option.labelKey)} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">
                {t('recipeForm.imageUrlLabel')}
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder={t('recipeForm.imageUrlPlaceholder')}
                className={inputClassName}
              />
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold text-navy">{t('recipeForm.ingredientsLabel')}</label>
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
                {t('recipeForm.addIngredient')}
              </button>
            </div>

            <div className="space-y-2">
              {ingredients.map((ing, idx) => (
                <div key={idx} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <input
                    type="text"
                    required
                    placeholder={t('recipeForm.ingredientPlaceholder')}
                    value={ing.name}
                    onChange={(e) => handleIngredientChange(idx, 'name', e.target.value)}
                    className="min-w-[8rem] flex-1 rounded-[10px] border border-line bg-surface px-2.5 py-2 text-xs text-ink focus:border-navy focus:outline-none max-md:min-h-11"
                  />
                  <input
                    type="number"
                    min="0.001"
                    step="any"
                    placeholder={t('recipeForm.qtyPlaceholder')}
                    value={ing.quantity ?? ''}
                    onChange={(e) =>
                      handleIngredientChange(
                        idx,
                        'quantity',
                        e.target.value === '' ? null : parseFloat(e.target.value)
                      )
                    }
                    className="w-16 rounded-[10px] border border-line bg-surface px-2 py-2 text-xs text-ink focus:border-navy focus:outline-none max-md:min-h-11"
                  />
                  <input
                    type="text"
                    placeholder={t('recipeForm.unitPlaceholder')}
                    value={ing.unit ?? ''}
                    onChange={(e) => handleIngredientChange(idx, 'unit', e.target.value)}
                    className="w-16 rounded-[10px] border border-line bg-surface px-2 py-2 text-xs text-ink focus:border-navy focus:outline-none max-md:min-h-11"
                  />
                  <label className="flex shrink-0 items-center gap-1 text-[11px] text-muted select-none">
                    <input
                      type="checkbox"
                      checked={ing.optional ?? false}
                      onChange={(e) => handleIngredientChange(idx, 'optional', e.target.checked)}
                      className="rounded border-line-strong"
                    />
                    {t('recipeForm.optionalShort')}
                  </label>
                  {ingredients.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setIngredients((prev) =>
                          prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                        )
                      }
                      className="inline-flex h-11 w-11 items-center justify-center rounded p-1 text-muted hover:text-urgent cursor-pointer"
                      aria-label={t('recipeForm.removeIngredientAria')}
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
              <label className="text-xs font-semibold text-navy">{t('recipeForm.stepsLabel')}</label>
              <button
                type="button"
                onClick={() => setSteps((prev) => [...prev, ''])}
                className="inline-flex items-center gap-1 text-xs font-medium text-navy hover:underline cursor-pointer"
              >
                <Plus size={13} />
                {t('recipeForm.addStep')}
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
                    placeholder={t('recipeForm.stepPlaceholder', { number: idx + 1 })}
                    value={step}
                    onChange={(e) =>
                      setSteps((prev) => {
                        const copy = [...prev]
                        copy[idx] = e.target.value
                        return copy
                      })
                    }
                    className="flex-1 rounded-[10px] border border-line bg-surface p-2.5 text-xs text-ink focus:border-navy focus:outline-none max-md:min-h-11"
                  />
                  {steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSteps((prev) =>
                          prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                        )
                      }
                      className="mt-1 inline-flex h-11 w-11 items-center justify-center rounded p-1 text-muted hover:text-urgent cursor-pointer"
                      aria-label={t('recipeForm.removeStepAria')}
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
              {t('recipeForm.cancel')}
            </Button>
            <Button type="submit" variant="primary" data-sound="none" disabled={saving}>
              {saving
                ? t('recipeForm.saving')
                : isEditing
                  ? t('recipeForm.saveChanges')
                  : t('recipeForm.createRecipe')}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
