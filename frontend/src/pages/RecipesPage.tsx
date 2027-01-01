import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Bookmark,
  Check,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { aiErrorCopy, checkIngredients, checkRecipeConflicts, generateRecipes } from '../api/client'
import { useRecipes } from '../hooks/useRecipes'
import { useSoundEffects } from '../context/useSoundEffects'
import { useFlipLayout } from '../hooks/useFlipLayout'
import RecipeCard from '../components/RecipeCard'
import RecipeDetailView from '../components/RecipeDetailView'
import RecipeFormModal from '../components/RecipeFormModal'
import ConfirmDialog from '../components/ConfirmDialog'
import HowToHelpButton from '../components/HowToHelpButton'
import MobileSettingsButton from '../components/MobileSettingsButton'
import RecipesHowToTour from '../components/RecipesHowTo'
import { usePageHowTo } from '../hooks/usePageHowTo'
import { RECIPES_HOWTO_STORAGE_KEY } from '../utils/howTo'
import { Button, Card, inputClassName, selectClassName } from '../components/ui'
import type { DietaryConflict, GeneratedRecipe, Recipe, RecipePayload } from '../api/types'
import { useTranslation } from 'react-i18next'

type FilterTab = 'all' | 'ready' | 'missing' | 'saved'

const SUGGESTION_CHIPS = [
  {
    id: 'quickDinner',
    labelKey: 'recipesPage.chipQuickDinner',
    promptKey: 'recipesPage.chipQuickDinnerPrompt',
    meal_type: 'dinner',
  },
  {
    id: 'expiring',
    labelKey: 'recipesPage.chipExpiring',
    promptKey: 'recipesPage.chipExpiringPrompt',
    meal_type: null,
  },
  {
    id: 'highProtein',
    labelKey: 'recipesPage.chipHighProtein',
    promptKey: 'recipesPage.chipHighProteinPrompt',
    meal_type: null,
  },
  {
    id: 'breakfast',
    labelKey: 'recipesPage.chipBreakfast',
    promptKey: 'recipesPage.chipBreakfastPrompt',
    meal_type: 'breakfast',
  },
] as const

const DIETARY_FILTER_OPTIONS: { value: string; labelKey: string }[] = [
  { value: 'vegetarian', labelKey: 'recipesPage.dietVegetarian' },
  { value: 'vegan', labelKey: 'recipesPage.dietVegan' },
  { value: 'gluten-free', labelKey: 'recipesPage.dietGlutenFree' },
  { value: 'dairy-free', labelKey: 'recipesPage.dietDairyFree' },
  { value: 'nut', labelKey: 'recipesPage.dietNut' },
  { value: 'egg', labelKey: 'recipesPage.dietEgg' },
  { value: 'shellfish', labelKey: 'recipesPage.dietShellfish' },
  { value: 'soy', labelKey: 'recipesPage.dietSoy' },
]

const DIETARY_PREFS_KEY = 'fridge-vision.dietary-filters.v1'

const parseCustomTerms = (raw: string): string[] =>
  raw.split(',').map((s) => s.trim()).filter(Boolean)

interface Props {
  onOpenSettings?: () => void
  /** Incremented when the Recipes nav item is tapped again, returning to the list. */
  resetSignal?: number
}

export default function RecipesPage({ onOpenSettings, resetSignal = 0 }: Props) {
  const { recipes, loading, error, refresh, create, update, remove, toggleSave, choosePhoto, uploadPhoto } =
    useRecipes()
  const { showHowTo, openHowTo, closeHowTo } = usePageHowTo(RECIPES_HOWTO_STORAGE_KEY)
  const { t, i18n } = useTranslation()
  const { playSound } = useSoundEffects()

  const [prompt, setPrompt] = useState('')
  const [generating, setGenerating] = useState(false)
  const [genError, setGenError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [lastGenerate, setLastGenerate] = useState<{
    userRequest: string
    mealType: string | null
  } | null>(null)
  const generatingRef = useRef(false)
  const [suggestions, setSuggestions] = useState<GeneratedRecipe[] | null>(null)
  const [genReply, setGenReply] = useState<string | null>(null)
  const [savedSuggestionKeys, setSavedSuggestionKeys] = useState<string[]>([])
  const [savingKey, setSavingKey] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [filterTab, setFilterTab] = useState<FilterTab>('all')
  const [selectedMealType, setSelectedMealType] = useState<string>('all')

  const [viewingId, setViewingId] = useState<string | null>(null)
  const [viewingDeletedRecipe, setViewingDeletedRecipe] = useState<Recipe | null>(null)
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Recipe | null>(null)
  const [deletedRecipeId, setDeletedRecipeId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Tapping the Recipes nav item while viewing one recipe returns to the list.
  const lastResetSignal = useRef(resetSignal)
  useEffect(() => {
    if (lastResetSignal.current === resetSignal) return
    lastResetSignal.current = resetSignal
    setViewingId(null)
    setViewingDeletedRecipe(null)
    setEditingRecipe(null)
    setIsCreateOpen(false)
    setPendingDelete(null)
  }, [resetSignal])

  const [dietaryPrefs, setDietaryPrefs] = useState<{ filters: string[]; custom: string }>(
    () => {
      try {
        const raw = localStorage.getItem(DIETARY_PREFS_KEY)
        if (raw) {
          const parsed = JSON.parse(raw)
          return { filters: parsed.filters ?? [], custom: parsed.custom ?? '' }
        }
      } catch { /* ignore corrupt prefs */ }
      return { filters: [], custom: '' }
    },
  )
  const [savedConflicts, setSavedConflicts] = useState<Record<string, DietaryConflict[]>>(
    {},
  )
  const [suggestionConflicts, setSuggestionConflicts] = useState<
    Record<string, DietaryConflict[]>
  >({})

  const dietaryFilters = dietaryPrefs.filters
  const customTerms = parseCustomTerms(dietaryPrefs.custom)

  // Persist filter choices so they're remembered on the next visit.
  useEffect(() => {
    try {
      localStorage.setItem(DIETARY_PREFS_KEY, JSON.stringify(dietaryPrefs))
    } catch { /* ignore */ }
  }, [dietaryPrefs])

  // Re-check saved recipes against the current filters whenever they change.
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await checkRecipeConflicts(dietaryFilters, customTerms)
        if (cancelled) return
        const map: Record<string, DietaryConflict[]> = {}
        for (const c of res.conflicts) map[c.recipe_id] = c.conflicts
        setSavedConflicts(map)
      } catch { /* keep previous flags on error */ }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dietaryFilters, dietaryPrefs.custom])

  const toggleDietaryFilter = (value: string) => {
    setDietaryPrefs((prev) => ({
      ...prev,
      filters: prev.filters.includes(value)
        ? prev.filters.filter((f) => f !== value)
        : [...prev.filters, value],
    }))
  }
  const clearDietaryFilters = () => setDietaryPrefs({ filters: [], custom: '' })

  // Re-check the current suggestions live so their badges follow the filters.
  useEffect(() => {
    if (!suggestions || suggestions.length === 0) {
      setSuggestionConflicts({})
      return
    }
    let cancelled = false
    ;(async () => {
      const entries = await Promise.all(
        suggestions.map(async (s, idx) => {
          const key = `${s.title}-${idx}`
          try {
            const res = await checkIngredients(s.ingredients, dietaryFilters, parseCustomTerms(dietaryPrefs.custom))
            return [key, res.conflicts] as const
          } catch {
            return [key, s.dietary_conflicts ?? []] as const
          }
        }),
      )
      if (cancelled) return
      setSuggestionConflicts(Object.fromEntries(entries))
    })()
    return () => { cancelled = true }
  }, [suggestions, dietaryFilters, dietaryPrefs.custom])

  const viewingRecipe = useMemo(
    () =>
      viewingId
        ? recipes.find((r) => r.id === viewingId) ??
          (viewingDeletedRecipe?.id === viewingId ? viewingDeletedRecipe : null)
        : null,
    [viewingId, viewingDeletedRecipe, recipes]
  )

  const mealTypes = useMemo(() => {
    const set = new Set<string>()
    for (const r of recipes) {
      if (r.meal_type && r.meal_type.trim() && r.meal_type !== 'string') {
        set.add(r.meal_type.trim())
      }
    }
    return Array.from(set)
  }, [recipes])

  const counts = useMemo(
    () => ({
      all: recipes.length,
      ready: recipes.filter((r) => r.can_make).length,
      missing: recipes.filter((r) => !r.can_make).length,
      saved: recipes.filter((r) => r.is_saved).length,
    }),
    [recipes]
  )

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return recipes.filter((r) => {
      if (q) {
        const hit =
          r.title.toLowerCase().includes(q) ||
          r.category?.toLowerCase().includes(q) ||
          r.ingredients.some((i) => i.name.toLowerCase().includes(q))
        if (!hit) return false
      }
      if (filterTab === 'ready' && !r.can_make) return false
      if (filterTab === 'missing' && r.can_make) return false
      if (filterTab === 'saved' && !r.is_saved) return false
      if (selectedMealType !== 'all') {
        if ((r.meal_type || '').toLowerCase() !== selectedMealType.toLowerCase()) return false
      }
      return true
    })
  }, [recipes, searchQuery, filterTab, selectedMealType])
  const recipeLayoutRef = useFlipLayout<HTMLDivElement>(filteredRecipes.map((recipe) => recipe.id).join(','))

  const runGenerate = async (userRequest: string, mealType: string | null = null) => {
    if (generatingRef.current) return
    generatingRef.current = true
    setLastGenerate({ userRequest, mealType })
    playSound('recipe')
    setGenerating(true)
    setGenError(null)
    setSaveError(null)
    setGenReply(null)
    try {
      const results = await generateRecipes({
        user_request: userRequest.trim() || null,
        meal_type: mealType,
        dietary_filters: dietaryFilters,
        custom_exclude: customTerms,
        language: i18n.language,
      })
      setSuggestions(results.recipes)
      setGenReply(results.reply)
      setSavedSuggestionKeys([])
      playSound('recipeDone')
    } catch (err) {
      setGenError(aiErrorCopy(err).message)
      playSound('error')
    } finally {
      generatingRef.current = false
      setGenerating(false)
    }
  }

  const handlePromptSubmit = async (e: FormEvent) => {
    e.preventDefault()
    await runGenerate(prompt)
  }

  const handleSaveSuggestion = async (suggestion: GeneratedRecipe, key: string) => {
    setSavingKey(key)
    setSaveError(null)
    try {
      await create({
        title: suggestion.title,
        steps: suggestion.steps,
        prep_minutes: suggestion.prep_minutes ?? null,
        meal_type: suggestion.meal_type ?? null,
        category: suggestion.category ?? null,
        ingredients: suggestion.ingredients,
        image_url: null,
        is_saved: true,
      })
      setSavedSuggestionKeys((prev) => (prev.includes(key) ? prev : [...prev, key]))
      playSound('editSave')
    } catch (err) {
      setSaveError((err as Error).message || t('recipesPage.saveErrorFallback'))
      playSound('error')
    } finally {
      setSavingKey(null)
    }
  }

  const handleToggleSave = async (recipe: Recipe) => {
    await toggleSave(recipe.id, !recipe.is_saved)
  }

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await remove(pendingDelete.id)
      if (viewingId === pendingDelete.id) setViewingDeletedRecipe(pendingDelete)
      setDeletedRecipeId(pendingDelete.id)
    } finally {
      setDeleting(false)
    }
  }

  const handleDismissDelete = () => {
    if (deletedRecipeId && viewingId === deletedRecipeId) {
      setViewingId(null)
      setViewingDeletedRecipe(null)
    }
    setDeletedRecipeId(null)
    setPendingDelete(null)
  }

  const handleCreateRecipe = async (payload: RecipePayload) => {
    await create({ ...payload, is_saved: false })
  }

  const handleUpdateRecipe = async (payload: RecipePayload) => {
    if (!editingRecipe) return
    await update(editingRecipe.id, {
      ...payload,
      is_saved: editingRecipe.is_saved,
      image_url: payload.image_url || editingRecipe.image_url,
    })
  }

  // Full clean Recipe detail view
  if (viewingRecipe) {
    return (
      <>
        <RecipeDetailView
          recipe={viewingRecipe}
          onBack={() => {
            setViewingId(null)
            setViewingDeletedRecipe(null)
          }}
          onEdit={(r) => setEditingRecipe(r)}
          onRequestDelete={(r) => setPendingDelete(r)}
          onToggleSave={handleToggleSave}
          onChoosePhoto={choosePhoto}
          onUploadPhoto={uploadPhoto}
          onInventoryChanged={refresh}
        />
        <RecipeFormModal
          key={editingRecipe?.id}
          initial={editingRecipe}
          isOpen={Boolean(editingRecipe)}
          onClose={() => setEditingRecipe(null)}
          onSubmit={handleUpdateRecipe}
        />
        <ConfirmDialog
          isOpen={Boolean(pendingDelete)}
          title={t('recipesPage.deleteTitle')}
          description={
            pendingDelete
              ? t('recipesPage.deleteDescription', { title: pendingDelete.title })
              : ''
          }
          confirmLabel={t('recipesPage.deleteConfirm')}
          busy={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={handleDismissDelete}
        />
        {showHowTo && <RecipesHowToTour onClose={closeHowTo} />}
      </>
    )
  }

  return (
    <div ref={recipeLayoutRef} className="space-y-3 sm:space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-[26px] font-semibold leading-none tracking-[-0.02em] text-navy sm:text-3xl">{t('recipesPage.title')}</h1>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              {loading
                ? t('recipesPage.loadingRecipes')
                : recipes.length === 1
                  ? t('recipesPage.recipeCountOne', { count: recipes.length })
                  : t('recipesPage.recipeCountOther', { count: recipes.length })}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 md:hidden">
            <Button variant="secondary" size="sm" className="min-h-10 px-3" onClick={() => setIsCreateOpen(true)}>
              <Plus size={15} />
              <span>{t('recipesPage.addRecipe')}</span>
            </Button>
            <HowToHelpButton
              onClick={openHowTo}
              label={t('recipesPage.replayHowTo')}
              className="h-10 w-10"
            />
            <MobileSettingsButton onClick={onOpenSettings} />
          </div>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <Button variant="secondary" onClick={() => setIsCreateOpen(true)}>
            <Plus size={16} />
            <span>{t('recipesPage.addRecipe')}</span>
          </Button>
          <HowToHelpButton
            onClick={openHowTo}
            label={t('recipesPage.replayHowTo')}
          />
        </div>
      </div>

      {/* Prompt bar + suggestion chips */}
      <Card className="space-y-2.5 p-3.5 sm:space-y-3 sm:p-5">
        <form onSubmit={handlePromptSubmit} className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={generating}
            placeholder={t('recipesPage.promptPlaceholder')}
            aria-label={t('recipesPage.promptAria')}
            className={`${inputClassName} min-w-0 flex-1 bg-bg/60 focus:bg-surface`}
          />
          <Button type="submit" variant="primary" disabled={generating} data-sound="none">
            {generating ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>{t('recipesPage.generating')}</span>
              </>
            ) : (
              <>
                <Sparkles size={15} />
                <span>{t('recipesPage.generate')}</span>
              </>
            )}
          </Button>
        </form>

        {genReply && (
          <div
            role="status"
            className="rounded-[12px] border border-primary-border bg-primary-soft px-4 py-3 text-sm text-primary-soft-ink"
          >
            {genReply}
          </div>
        )}

        <div className="fv-scrollbar-none -mx-3.5 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-3.5 pb-0.5 sm:mx-0 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-0 sm:pb-0">
          {SUGGESTION_CHIPS.map((chip) => {
            const label = t(chip.labelKey)
            return (
              <button
                key={chip.id}
                type="button"
                data-sound="none"
                disabled={generating}
                onClick={() => {
                  if (generatingRef.current) return
                  setPrompt(label)
                  void runGenerate(t(chip.promptKey), chip.meal_type)
                }}
                className="shrink-0 whitespace-nowrap max-md:min-h-10 rounded-full border border-line bg-bg/60 px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface-hover cursor-pointer disabled:opacity-50 sm:px-3.5"
              >
                {label}
              </button>
            )
          })}
        </div>

        {genError && (
          <div
            role="alert"
            className="flex flex-wrap items-start justify-between gap-2 rounded-[10px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs font-medium text-urgent-soft-ink"
          >
            <div className="flex min-w-0 flex-1 items-start gap-2">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{genError}</span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={generating || !lastGenerate}
              onClick={() => {
                if (lastGenerate) {
                  void runGenerate(lastGenerate.userRequest, lastGenerate.mealType)
                }
              }}
            >
              <RefreshCw size={13} />
              <span>{t('recipesPage.tryAgain')}</span>
            </Button>
          </div>
        )}

        {saveError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[10px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs font-medium text-urgent-soft-ink"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {/* Dietary & allergy filters */}
        <div className="space-y-3 border-t border-line pt-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-navy">{t('recipesPage.dietaryTitle')}</h2>
              <p className="mt-0.5 text-xs text-muted">
                {t('recipesPage.dietaryIntro')} {t('recipesPage.checkLabelsNote')}
              </p>
            </div>
            {(dietaryFilters.length > 0 || dietaryPrefs.custom) && (
              <Button variant="ghost" size="sm" onClick={clearDietaryFilters} data-sound="none">
                {t('recipesPage.clearFilters')}
              </Button>
            )}
          </div>

          <div className="fv-scrollbar-none -mx-3.5 flex flex-nowrap gap-1.5 overflow-x-auto px-3.5 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            {DIETARY_FILTER_OPTIONS.map((opt) => {
              const active = dietaryFilters.includes(opt.value)
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleDietaryFilter(opt.value)}
                  className={[
                    'shrink-0 whitespace-nowrap max-md:min-h-10 rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors',
                    active
                      ? 'border-primary bg-primary text-primary-ink'
                      : 'border-line bg-surface text-ink hover:bg-surface-hover',
                  ].join(' ')}
                >
                  {t(opt.labelKey)}
                </button>
              )
            })}
          </div>

          <div className="flex flex-col gap-1 sm:flex-row sm:items-center">
            <input
              type="text"
              value={dietaryPrefs.custom}
              onChange={(e) => setDietaryPrefs((p) => ({ ...p, custom: e.target.value }))}
              placeholder={t('recipesPage.customExcludePlaceholder')}
              aria-label={t('recipesPage.customExcludeAria')}
              className={`${inputClassName} sm:max-w-md`}
            />
            <span className="text-[11px] text-muted sm:pl-2">
              {customTerms.length > 0
                ? t('recipesPage.avoiding', { terms: customTerms.join(', ') })
                : t('recipesPage.noCustomIngredients')}
            </span>
          </div>
        </div>
      </Card>

      {/* Inline AI suggestions (images are NOT generated until saved to library) */}
      {suggestions && (
        <section className="animate-fade-in space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-navy">{t('recipesPage.suggestionsTitle')}</h2>
              <p className="text-xs text-muted">
                {t('recipesPage.suggestionsSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSuggestions(null)
                setGenReply(null)
              }}
              className="rounded-[10px] p-1.5 text-muted hover:bg-surface-subtle hover:text-ink cursor-pointer"
              aria-label={t('recipesPage.dismissSuggestionsAria')}
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {suggestions.map((s, idx) => {
              const key = `${s.title}-${idx}`
              const isSaved = savedSuggestionKeys.includes(key)
              const isSaving = savingKey === key
              const conflicts = suggestionConflicts[key] ?? s.dietary_conflicts ?? []
              const missingItems = s.missing_ingredients
                ? `${s.missing_ingredients.slice(0, 6).join(', ')}${
                    s.missing_ingredients.length > 6
                      ? ` ${t('recipesPage.moreCount', {
                          count: s.missing_ingredients.length - 6,
                        })}`
                      : ''
                  }`
                : ''
              const conflictItems = `${conflicts
                .slice(0, 4)
                .map((c) =>
                  c.optional
                    ? t('recipesPage.conflictItemOptional', { ingredient: c.ingredient })
                    : c.ingredient,
                )
                .join(', ')}${
                conflicts.length > 4
                  ? ` ${t('recipesPage.moreCount', { count: conflicts.length - 4 })}`
                  : ''
              }`
              return (
                <Card key={key} className="flex flex-col justify-between gap-3 p-4">
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold leading-snug text-navy">{s.title}</h3>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
                      {s.prep_minutes != null && s.prep_minutes > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} />
                          {t('recipesPage.prepMinutes', { minutes: s.prep_minutes })}
                        </span>
                      )}
                      {s.meal_type && <span className="capitalize">{s.meal_type}</span>}
                    </div>
                    <p className="text-xs text-muted leading-relaxed">
                      {s.ingredients.map((i) => i.name).slice(0, 5).join(', ')}
                      {s.ingredients.length > 5
                        ? ` ${t('recipesPage.moreCount', { count: s.ingredients.length - 5 })}`
                        : ''}
                    </p>
                    {s.missing_ingredients && s.missing_ingredients.length > 0 && (
                      <p className="text-[11px] font-medium text-soon-soft-ink">
                        {t('recipesPage.missingIngredients', { items: missingItems })}
                      </p>
                    )}
                    {conflicts.length > 0 && (
                      <p className="flex items-start gap-1 text-[11px] font-medium text-urgent-soft-ink">
                        <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                        <span>{t('recipesPage.conflictsWithFilters', { items: conflictItems })}</span>
                      </p>
                    )}
                  </div>

                  <Button
                    size="sm"
                    variant={isSaved ? 'forest' : 'primary'}
                    disabled={isSaved || isSaving}
                    data-sound="none"
                    onClick={() => handleSaveSuggestion(s, key)}
                    className="w-full"
                  >
                    {isSaved ? <Check size={14} /> : <Bookmark size={14} />}
                    <span>
                      {isSaving
                        ? t('recipesPage.saving')
                        : isSaved
                          ? t('recipesPage.saved')
                          : t('recipesPage.save')}
                    </span>
                  </Button>
                </Card>
              )
            })}
          </div>
        </section>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-[12px] border border-urgent-border bg-urgent-soft px-4 py-3 text-sm text-urgent-soft-ink">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs, search & meal filter */}
      {!loading && recipes.length > 0 && (
        <div className="space-y-3">
          <div className="fv-scrollbar-none -mx-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto border-b border-line px-4 pb-3 sm:mx-0 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-0">
            {(
              [
                { id: 'all', label: t('recipesPage.tabAll'), count: counts.all },
                { id: 'ready', label: t('recipesPage.tabReady'), count: counts.ready },
                { id: 'missing', label: t('recipesPage.tabMissing'), count: counts.missing },
                { id: 'saved', label: t('recipesPage.tabSaved'), count: counts.saved },
              ] as const
            ).map((tab) => {
              const active = filterTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilterTab(tab.id)}
                  className={[
                    'inline-flex shrink-0 whitespace-nowrap max-md:min-h-10 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy',
                    active
                      ? 'border-primary bg-primary text-primary-ink'
                      : 'border-line bg-surface text-ink hover:bg-surface-hover',
                  ].join(' ')}
                >
                  <span>{tab.label}</span>
                  <span
                    className={[
                      'rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums',
                      active ? 'bg-primary-ink/10 text-primary-ink' : 'bg-bg text-muted',
                    ].join(' ')}
                  >
                    {tab.count}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-row items-center gap-2 sm:gap-2.5">
            <div className="relative min-w-0 flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted sm:left-3.5"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('recipesPage.searchPlaceholder')}
                className={`${inputClassName} max-md:min-h-10 max-md:py-2 pl-9 pr-9 sm:pl-10`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t('recipesPage.clearSearchAria')}
                  className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted hover:text-ink"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {mealTypes.length > 0 && (
              <div className="shrink-0 sm:w-44">
                <select
                  value={selectedMealType}
                  onChange={(e) => setSelectedMealType(e.target.value)}
                  aria-label={t('recipesPage.filterByMealAria')}
                  className={`${selectClassName} max-md:min-h-10 max-md:w-[6.75rem] max-md:px-2.5 max-md:py-2 max-md:text-xs`}
                >
                  <option value="all">{t('recipesPage.allMeals')}</option>
                  {mealTypes.map((mt) => (
                    <option key={mt} value={mt} className="capitalize">
                      {mt.charAt(0).toUpperCase() + mt.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recipe grid */}
      {loading ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <li key={n} className="skeleton h-72 rounded-[16px]" />
          ))}
        </ul>
      ) : recipes.length === 0 ? (
        <Card className="p-10 text-center">
          <h2 className="text-base font-semibold text-navy">{t('recipesPage.emptyTitle')}</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted">
            {t('recipesPage.emptyDescription')}
          </p>
        </Card>
      ) : filteredRecipes.length === 0 ? (
        <Card className="p-8 text-center">
          <h2 className="text-base font-semibold text-navy">
            {filterTab === 'saved' ? t('recipesPage.noSavedTitle') : t('recipesPage.noMatchTitle')}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {filterTab === 'saved'
              ? t('recipesPage.noSavedDescription')
              : t('recipesPage.noMatchDescription')}
          </p>
          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => {
              setSearchQuery('')
              setFilterTab('all')
              setSelectedMealType('all')
            }}
          >
            {t('recipesPage.showAllRecipes')}
          </Button>
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRecipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              onView={(r) => setViewingId(r.id)}
              onEdit={(r) => setEditingRecipe(r)}
              onRequestDelete={(r) => setPendingDelete(r)}
              onToggleSave={handleToggleSave}
              dietaryConflicts={savedConflicts[recipe.id]}
            />
          ))}
        </ul>
      )}

      <RecipeFormModal
        key="new-recipe"
        initial={null}
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateRecipe}
      />
      <RecipeFormModal
        key={editingRecipe?.id}
        initial={editingRecipe}
        isOpen={Boolean(editingRecipe)}
        onClose={() => setEditingRecipe(null)}
        onSubmit={handleUpdateRecipe}
      />
      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title={t('recipesPage.deleteTitle')}
        description={
          pendingDelete
            ? t('recipesPage.deleteDescription', { title: pendingDelete.title })
            : ''
        }
        confirmLabel={t('recipesPage.deleteConfirm')}
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={handleDismissDelete}
      />
      {showHowTo && <RecipesHowToTour onClose={closeHowTo} />}
    </div>
  )
}
