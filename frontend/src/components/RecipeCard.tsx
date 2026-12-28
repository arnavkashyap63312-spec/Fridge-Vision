import { AlertTriangle, Bookmark, Clock, Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { DietaryConflict, Recipe } from '../api/types'
import RecipeImage from './RecipeImage'
import { Button } from './ui'

interface Props {
  recipe: Recipe
  onView: (recipe: Recipe) => void
  onEdit: (recipe: Recipe) => void
  onRequestDelete: (recipe: Recipe) => void
  onToggleSave: (recipe: Recipe) => void
  dietaryConflicts?: DietaryConflict[]
}

export default function RecipeCard({
  recipe,
  onView,
  onEdit,
  onRequestDelete,
  onToggleSave,
  dietaryConflicts,
}: Props) {
  const { t } = useTranslation()
  const inFridgeCount = recipe.ingredients.filter((i) => i.in_fridge).length
  const missingCount = recipe.ingredients.filter((i) => !i.in_fridge && !i.optional).length

  return (
    <li data-layout-key={`recipe:${recipe.id}`} className="group flex flex-col overflow-hidden rounded-[16px] border border-line bg-surface shadow-[var(--shadow-card)] transition-colors hover:border-line-strong">
      {/* Large clickable image */}
      <button
        type="button"
        data-sound="open"
        onClick={() => onView(recipe)}
        className="relative block w-full text-left cursor-pointer focus:outline-none"
        aria-label={t('recipeCard.openAria', { title: recipe.title })}
      >
        <RecipeImage
          recipe={recipe}
          aspectClass="aspect-[16/10]"
          roundedClass="rounded-none border-x-0 border-t-0"
        />
      </button>

      {/* Card body */}
      <div className="flex flex-1 flex-col justify-between gap-3.5 p-4">
        <div className="space-y-2">
          {/* Full title, wraps cleanly up to 2 lines — never cut off */}
          <button
            type="button"
            data-sound="open"
            onClick={() => onView(recipe)}
            className="block w-full text-left cursor-pointer"
          >
            <h3 className="text-[15px] font-semibold leading-snug text-navy group-hover:underline break-words">
              {recipe.title}
            </h3>
          </button>

          {/* Time & meal type */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
            {recipe.prep_minutes != null && recipe.prep_minutes > 0 && (
              <span className="inline-flex items-center gap-1">
                <Clock size={12} />
                {t('recipeCard.prepMinutes', { minutes: recipe.prep_minutes })}
              </span>
            )}
            {recipe.meal_type && recipe.meal_type !== 'string' && (
              <span className="capitalize">{recipe.meal_type}</span>
            )}
          </div>

          {/* Have vs. missing count */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-forest">
              {t('recipeCard.haveCount', { count: inFridgeCount })}
            </span>
            <span className="text-line-strong" aria-hidden="true">·</span>
            <span className={missingCount > 0 ? 'font-medium text-primary-soft-ink' : 'text-muted'}>
              {t('recipeCard.missingCount', { count: missingCount })}
            </span>
          </div>

          {dietaryConflicts && dietaryConflicts.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px]">
              <AlertTriangle size={12} className="text-urgent-soft-ink shrink-0" />
              <span className="font-medium text-urgent-soft-ink">
                {t('recipeCard.conflictsWithFilters')}
              </span>
              <span className="text-urgent-soft-ink">
                {dietaryConflicts
                  .slice(0, 4)
                  .map((c) =>
                    c.optional
                      ? t('recipeCard.conflictItemOptional', { ingredient: c.ingredient })
                      : c.ingredient,
                  )
                  .join(', ')}
                {dietaryConflicts.length > 4
                  ? ` ${t('recipeCard.moreCount', { count: dietaryConflicts.length - 4 })}`
                  : ''}
              </span>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
          <Button
            size="sm"
            variant={recipe.is_saved ? 'primary' : 'secondary'}
            data-sound="editSave"
            onClick={() => onToggleSave(recipe)}
            aria-pressed={recipe.is_saved}
            aria-label={
              recipe.is_saved
                ? t('recipeCard.unsaveAria', { title: recipe.title })
                : t('recipeCard.saveAria', { title: recipe.title })
            }
          >
            <Bookmark size={13} fill={recipe.is_saved ? 'currentColor' : 'none'} />
            <span>{recipe.is_saved ? t('recipeCard.saved') : t('recipeCard.save')}</span>
          </Button>

          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              data-sound="open"
              onClick={() => onEdit(recipe)}
              aria-label={t('recipeCard.editAria', { title: recipe.title })}
              className="px-2"
            >
              <Pencil size={14} />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              data-sound="open"
              onClick={() => onRequestDelete(recipe)}
              aria-label={t('recipeCard.deleteAria', { title: recipe.title })}
              className="px-2 hover:bg-urgent-soft hover:text-urgent-soft-ink"
            >
              <Trash2 size={14} />
            </Button>
          </div>
        </div>
      </div>
    </li>
  )
}
