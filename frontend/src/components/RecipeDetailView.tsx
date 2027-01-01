import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Camera,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  HelpCircle,
  Loader2,
  Package,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import { cookRecipe, undoConsume, updatePackageSize } from '../api/client'
import type { Recipe, RecipeCookResponse, RecipeIngredient } from '../api/types'
import { useSoundEffects } from '../context/useSoundEffects'
import RecipeImage from './RecipeImage'
import RecipePhotoPicker from './RecipePhotoPicker'
import { Button, Card } from './ui'

interface Props {
  recipe: Recipe
  onBack: () => void
  onEdit: (recipe: Recipe) => void
  onRequestDelete: (recipe: Recipe) => void
  onToggleSave: (recipe: Recipe) => void
  onChoosePhoto: (recipeId: string, photoId: number) => Promise<Recipe>
  onUploadPhoto: (recipeId: string, file: File) => Promise<Recipe>
  onInventoryChanged?: () => Promise<void> | void
}

function formatIngredientNeed(ing: RecipeIngredient): string {
  const parts: string[] = []
  if (ing.quantity != null && ing.quantity > 0) parts.push(String(ing.quantity))
  if (ing.unit) parts.push(ing.unit)
  return parts.join(' ')
}

export default function RecipeDetailView({
  recipe,
  onBack,
  onEdit,
  onRequestDelete,
  onToggleSave,
  onChoosePhoto,
  onUploadPhoto,
  onInventoryChanged,
}: Props) {
  const { t } = useTranslation()
  const { playSound } = useSoundEffects()
  const [photoPickerOpen, setPhotoPickerOpen] = useState(false)
  const [cookOpen, setCookOpen] = useState(false)
  const [cooking, setCooking] = useState(false)
  const [cookError, setCookError] = useState<string | null>(null)
  const [cookedResult, setCookedResult] = useState<RecipeCookResponse | null>(null)
  const [undoing, setUndoing] = useState(false)
  const [undoError, setUndoError] = useState<string | null>(null)

  const [pkgInputs, setPkgInputs] = useState<Record<string, { qty: string; unit: string }>>({})
  const [savingPkgId, setSavingPkgId] = useState<string | null>(null)
  const [pkgError, setPkgError] = useState<string | null>(null)

  const inFridgeCount = recipe.ingredients.filter((i) => i.in_fridge && i.enough !== false).length
  const shortCount = recipe.ingredients.filter((i) => i.availability_status === 'short').length
  const missingRequired = recipe.ingredients.filter(
    (i) => (!i.in_fridge || i.enough === false) && !i.optional,
  )
  const deductibleIngredients = recipe.ingredients.filter(
    (i) =>
      i.matched_item_id &&
      i.amount_to_deduct != null &&
      i.amount_to_deduct > 0 &&
      i.availability_status === 'enough',
  )

  const handleSavePkg = async (ing: RecipeIngredient) => {
    const itemId = ing.matched_item_id
    if (!itemId) return
    const current = pkgInputs[itemId] ?? {
      qty: '',
      unit: ing.suggested_package_unit ?? ing.unit ?? '',
    }
    const parsed = Number(current.qty)
    const cleanUnit = current.unit.trim()
    if (!Number.isFinite(parsed) || parsed <= 0 || !cleanUnit) {
      setPkgError(t('recipeDetail.enterPositiveQtyUnit'))
      return
    }
    setSavingPkgId(itemId)
    setPkgError(null)
    try {
      await updatePackageSize(itemId, parsed, cleanUnit)
      await onInventoryChanged?.()
      playSound('editSave')
    } catch (err) {
      setPkgError((err as Error).message || t('recipeDetail.savePackageError'))
      playSound('error')
    } finally {
      setSavingPkgId(null)
    }
  }

  const handleConfirmCook = async () => {
    if (deductibleIngredients.length === 0 || cooking) return
    setCooking(true)
    setCookError(null)
    setUndoError(null)
    try {
      const updates = deductibleIngredients.map((ing) => ({
        item_id: ing.matched_item_id!,
        amount_consumed: ing.amount_to_deduct!,
      }))
      const result = await cookRecipe(recipe.id, updates)
      setCookedResult(result)
      setCookOpen(false)
      playSound('editSave')
      await onInventoryChanged?.()
    } catch (err) {
      setCookError((err as Error).message || t('recipeDetail.updateInventoryError'))
      playSound('error')
    } finally {
      setCooking(false)
    }
  }

  const handleUndoCook = async () => {
    if (!cookedResult || undoing) return
    setUndoing(true)
    setUndoError(null)
    try {
      await undoConsume(cookedResult.undo)
      setCookedResult(null)
      playSound('add')
      await onInventoryChanged?.()
    } catch (err) {
      setUndoError((err as Error).message || t('recipeDetail.undoChangesError'))
      playSound('error')
    } finally {
      setUndoing(false)
    }
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button size="sm" variant="secondary" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>{t('recipeDetail.backToRecipes')}</span>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="forest"
            data-sound="open"
            onClick={() => {
              setCookError(null)
              setCookOpen((open) => !open)
            }}
          >
            <ChefHat size={14} />
            <span>{t('recipeDetail.cookedThis')}</span>
          </Button>
          <Button
            size="sm"
            variant={recipe.is_saved ? 'primary' : 'secondary'}
            data-sound="editSave"
            onClick={() => onToggleSave(recipe)}
            aria-pressed={recipe.is_saved}
          >
            <Bookmark size={14} fill={recipe.is_saved ? 'currentColor' : 'none'} />
            <span>{recipe.is_saved ? t('recipeDetail.saved') : t('recipeDetail.saveRecipe')}</span>
          </Button>
          <Button size="sm" variant="secondary" data-sound="open" onClick={() => onEdit(recipe)}>
            <Pencil size={14} />
            <span className="hidden sm:inline">{t('recipeDetail.edit')}</span>
          </Button>
          <Button
            size="sm"
            variant="danger"
            data-sound="open"
            onClick={() => onRequestDelete(recipe)}
            aria-label={t('recipeDetail.deleteAria', { title: recipe.title })}
          >
            <Trash2 size={14} />
            <span className="hidden sm:inline">{t('recipeDetail.delete')}</span>
          </Button>
        </div>
      </div>

      {/* Cooked confirmation / Undo banner */}
      {cookedResult && (
        <Card className="animate-fade-in border-forest-border bg-forest-soft/40 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-forest-border bg-forest-soft text-forest-soft-ink">
                <CheckCircle2 size={18} />
              </span>
              <div>
                <p className="text-sm font-semibold text-navy">{cookedResult.message}</p>
                <ul className="mt-2 space-y-1 text-xs text-ink">
                  {cookedResult.changes.map((c) => (
                    <li key={c.item_id} className="flex flex-wrap items-center gap-1.5 tabular-nums">
                      <span className="font-medium">{c.item_name}:</span>
                      <span className="text-muted">{c.display_before ?? `${c.quantity_before} ${c.unit}`}</span>
                      <ArrowRight size={12} className="text-muted" aria-hidden="true" />
                      <span className="font-semibold text-navy">
                        {c.removed
                          ? t('recipeDetail.removedValue')
                          : c.display_after ?? `${c.quantity_after} ${c.unit}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <Button
              size="sm"
              variant="secondary"
              disabled={undoing}
              onClick={() => void handleUndoCook()}
            >
              {undoing ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>{t('recipeDetail.undoing')}</span>
                </>
              ) : (
                <>
                  <RotateCcw size={13} />
                  <span>{t('recipeDetail.undo')}</span>
                </>
              )}
            </Button>
          </div>
          {undoError && (
            <p className="mt-2 text-xs font-medium text-urgent-soft-ink">{undoError}</p>
          )}
        </Card>
      )}

      {/* Confirm "I cooked this" drawer */}
      {cookOpen && (
        <Card className="animate-fade-in border-primary-border p-4 sm:p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-navy">
                {t('recipeDetail.confirmCookTitle', { title: recipe.title })}
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                {t('recipeDetail.confirmCookDescription')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCookOpen(false)}
              className="cursor-pointer rounded-[10px] p-1 text-muted hover:bg-surface-subtle hover:text-ink"
              aria-label={t('recipeDetail.closeCookAria')}
            >
              <X size={16} />
            </button>
          </div>

          {deductibleIngredients.length === 0 ? (
            <p className="text-xs text-muted">
              {t('recipeDetail.noDeductibleIngredients')}
            </p>
          ) : (
            <ul className="divide-y divide-line rounded-[12px] border border-line bg-bg/50 px-3.5">
              {deductibleIngredients.map((ing, idx) => (
                <li
                  key={idx}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <span className="font-medium text-ink">
                    {ing.matched_item_name ?? ing.name}
                    {ing.needed_display && (
                      <span className="ml-1.5 font-normal text-muted">(-{ing.needed_display})</span>
                    )}
                  </span>
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <span className="text-muted">{ing.available_display}</span>
                    <ArrowRight size={12} className="text-muted" aria-hidden="true" />
                    <span className="font-semibold text-navy">
                      {t('recipeDetail.leftCount', { amount: ing.after_display })}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}

          {cookError && (
            <p className="flex items-center gap-2 rounded-[10px] border border-urgent-border bg-urgent-soft px-3 py-2 text-xs text-urgent-soft-ink">
              <AlertCircle size={14} className="shrink-0" />
              <span>{cookError}</span>
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button size="sm" variant="secondary" disabled={cooking} onClick={() => setCookOpen(false)}>
              {t('recipeDetail.cancel')}
            </Button>
            <Button
              size="sm"
              variant="primary"
              disabled={cooking || deductibleIngredients.length === 0}
              onClick={() => void handleConfirmCook()}
            >
              {cooking ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>{t('recipeDetail.updating')}</span>
                </>
              ) : (
                <>
                  <Check size={14} />
                  <span>
                    {t('recipeDetail.confirmSubtract', { count: deductibleIngredients.length })}
                  </span>
                </>
              )}
            </Button>
          </div>
        </Card>
      )}

      {/* Hero image */}
      <div>
        <div className="relative">
          <RecipeImage
            recipe={recipe}
            aspectClass="aspect-[16/9] sm:aspect-[21/9]"
            roundedClass="rounded-[16px]"
            showCredit
          />
          <Button
            size="sm"
            variant="secondary"
            data-sound="open"
            onClick={() => setPhotoPickerOpen(true)}
            className="absolute right-3 top-3 z-10 bg-surface/90 shadow-[var(--shadow-card)] backdrop-blur-sm"
          >
            <Camera size={14} />
            <span>{t('recipeDetail.changePhoto')}</span>
          </Button>
        </div>
        <p className="mt-2 px-1 text-[11px] leading-snug text-muted">
          {t('recipeImage.disclaimer')}
        </p>
      </div>

      {photoPickerOpen && (
        <RecipePhotoPicker
          recipe={recipe}
          onClose={() => setPhotoPickerOpen(false)}
          onChoosePhoto={onChoosePhoto}
          onUploadPhoto={onUploadPhoto}
        />
      )}

      {/* Title & metadata */}
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
          {recipe.title}
        </h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          {recipe.prep_minutes != null && recipe.prep_minutes > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Clock size={14} />
              {t('recipeDetail.prepMinutes', { minutes: recipe.prep_minutes })}
            </span>
          )}
          {recipe.meal_type && recipe.meal_type !== 'string' && (
            <span className="capitalize">{recipe.meal_type}</span>
          )}
          {recipe.category && recipe.category !== 'string' && (
            <span className="capitalize">{recipe.category}</span>
          )}
          <span className="text-line-strong" aria-hidden="true">·</span>
          <span className="font-medium text-forest">
            {t('recipeDetail.haveEnoughCount', { count: inFridgeCount })}
          </span>
          {shortCount > 0 && (
            <span className="font-medium text-soon-soft-ink">
              {t('recipeDetail.shortCount', { count: shortCount })}
            </span>
          )}
          <span
            className={
              missingRequired.length > 0 ? 'font-medium text-primary-soft-ink' : 'text-muted'
            }
          >
            {missingRequired.length === 0
              ? t('recipeDetail.missingNone')
              : t('recipeDetail.missingSome', { count: missingRequired.length })}
          </span>
        </div>
      </div>

      {/* Content grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Ingredients */}
        <Card className="h-fit p-5 lg:col-span-2">
          <h2 className="text-base font-semibold text-navy">
            {t('recipeDetail.ingredientsHeading', { count: recipe.ingredients.length })}
          </h2>
          {pkgError && (
            <p className="mt-2 rounded-[10px] border border-urgent-border bg-urgent-soft px-3 py-2 text-xs text-urgent-soft-ink">
              {pkgError}
            </p>
          )}
          <ul className="mt-3 divide-y divide-line">
            {recipe.ingredients.map((ing, i) => {
              const status = ing.availability_status ?? (ing.in_fridge ? 'enough' : 'missing')
              const isEnough = status === 'enough'
              const isShort = status === 'short'
              const isNeedsPkg = status === 'needs_package_size'
              const isNeedsConv = status === 'needs_conversion'
              const needText = formatIngredientNeed(ing)
              const pkgKey = ing.matched_item_id ?? ''
              const pkgState = pkgInputs[pkgKey] ?? {
                qty: '',
                unit: ing.suggested_package_unit ?? ing.unit ?? '',
              }

              return (
                <li key={i} className="space-y-2 py-2.5 text-sm">
                  <div className="flex items-start gap-2.5">
                    <span
                      className={[
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                        isEnough
                          ? 'bg-forest-soft text-forest-soft-ink'
                          : isShort || isNeedsPkg || isNeedsConv
                            ? 'bg-soon-soft text-soon-soft-ink'
                            : 'bg-primary-soft text-primary-soft-ink',
                      ].join(' ')}
                      aria-label={
                        isEnough
                          ? t('recipeDetail.availabilityEnough')
                          : isShort
                            ? t('recipeDetail.availabilityShort')
                            : isNeedsPkg
                              ? t('recipeDetail.availabilityNeedsPackage')
                              : isNeedsConv
                                ? t('recipeDetail.availabilityNeedsConversion')
                                : t('recipeDetail.availabilityMissing')
                      }
                    >
                      {isEnough ? (
                        <Check size={12} />
                      ) : isNeedsPkg ? (
                        <Package size={11} />
                      ) : isShort || isNeedsConv ? (
                        <HelpCircle size={12} />
                      ) : (
                        <X size={12} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink">
                        {ing.name}
                        {needText && (
                          <span className="ml-1.5 text-xs font-normal text-muted">
                            {needText}
                          </span>
                        )}
                        {ing.optional && (
                          <span className="ml-1.5 text-xs font-normal text-muted">
                            {t('recipeDetail.optionalSuffix')}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted">
                        {ing.status_message ||
                          (ing.in_fridge
                            ? t('recipeDetail.statusHave')
                            : t('recipeDetail.statusMissing'))}
                      </p>
                    </div>
                  </div>

                  {isNeedsPkg && ing.matched_item_id && (
                    <div className="ml-7 flex flex-wrap items-center gap-1.5 rounded-[10px] border border-soon-border bg-soon-soft px-2.5 py-2 text-[11px] text-soon-soft-ink">
                      <span className="font-medium">
                        {t('recipeDetail.packageEquals', {
                          unit: ing.matched_item_unit || t('recipeDetail.unitPack'),
                        })}
                      </span>
                      <input
                        type="number"
                        min="0.001"
                        step="any"
                        placeholder={t('recipeDetail.quantityPlaceholder')}
                        value={pkgState.qty}
                        onChange={(e) =>
                          setPkgInputs((prev) => ({
                            ...prev,
                            [pkgKey]: { ...pkgState, qty: e.target.value },
                          }))
                        }
                        className="w-16 rounded-[8px] border border-soon-border bg-surface px-2 py-1 text-[11px] text-ink"
                      />
                      <input
                        type="text"
                        placeholder={t('recipeDetail.unitPlaceholder')}
                        value={pkgState.unit}
                        onChange={(e) =>
                          setPkgInputs((prev) => ({
                            ...prev,
                            [pkgKey]: { ...pkgState, unit: e.target.value },
                          }))
                        }
                        className="w-20 rounded-[8px] border border-soon-border bg-surface px-2 py-1 text-[11px] text-ink"
                      />
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={savingPkgId === pkgKey}
                        onClick={() => void handleSavePkg(ing)}
                      >
                        {savingPkgId === pkgKey
                          ? t('recipeDetail.saving')
                          : t('recipeDetail.save')}
                      </Button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </Card>

        {/* Numbered Steps */}
        <Card className="p-5 lg:col-span-3">
          <h2 className="text-base font-semibold text-navy">
            {t('recipeDetail.stepsHeading', { count: recipe.steps.length })}
          </h2>
          <ol className="mt-3 space-y-3">
            {recipe.steps.map((step, idx) => (
              <li key={idx} className="flex items-start gap-3.5 text-sm leading-relaxed text-ink">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-xs font-semibold text-navy">
                  {idx + 1}
                </span>
                <span className="flex-1 pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  )
}
