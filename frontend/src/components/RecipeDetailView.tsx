import { useState } from 'react'
import { ArrowLeft, Bookmark, Camera, Check, Clock, Pencil, Trash2, X } from 'lucide-react'
import type { Recipe } from '../api/types'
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
}

export default function RecipeDetailView({
  recipe,
  onBack,
  onEdit,
  onRequestDelete,
  onToggleSave,
  onChoosePhoto,
  onUploadPhoto,
}: Props) {
  const [photoPickerOpen, setPhotoPickerOpen] = useState(false)
  const inFridgeCount = recipe.ingredients.filter((i) => i.in_fridge).length
  const missingRequired = recipe.ingredients.filter((i) => !i.in_fridge && !i.optional)

  return (
    <div className="animate-fade-in space-y-6">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button size="sm" variant="secondary" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>Back to Recipes</span>
        </Button>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={recipe.is_saved ? 'primary' : 'secondary'}
            data-sound="editSave"
            onClick={() => onToggleSave(recipe)}
            aria-pressed={recipe.is_saved}
          >
            <Bookmark size={14} fill={recipe.is_saved ? 'currentColor' : 'none'} />
            <span>{recipe.is_saved ? 'Saved' : 'Save recipe'}</span>
          </Button>
          <Button size="sm" variant="secondary" data-sound="open" onClick={() => onEdit(recipe)}>
            <Pencil size={14} />
            <span className="hidden sm:inline">Edit</span>
          </Button>
          <Button
            size="sm"
            variant="danger"
            data-sound="open"
            onClick={() => onRequestDelete(recipe)}
            aria-label={`Delete ${recipe.title}`}
          >
            <Trash2 size={14} />
            <span className="hidden sm:inline">Delete</span>
          </Button>
        </div>
      </div>

      {/* Hero image */}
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
          <span>Change photo</span>
        </Button>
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
              {recipe.prep_minutes} min
            </span>
          )}
          {recipe.meal_type && recipe.meal_type !== 'string' && (
            <span className="capitalize">{recipe.meal_type}</span>
          )}
          {recipe.category && recipe.category !== 'string' && (
            <span className="capitalize">{recipe.category}</span>
          )}
          <span className="text-line-strong" aria-hidden="true">·</span>
          <span className="font-medium text-forest">{inFridgeCount} have</span>
          <span className={missingRequired.length > 0 ? 'font-medium text-primary-soft-ink' : 'text-muted'}>
            {missingRequired.length === 0 ? '0 missing' : `${missingRequired.length} missing`}
          </span>
        </div>
      </div>

      {/* Content grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Ingredients */}
        <Card className="h-fit p-5 lg:col-span-2">
          <h2 className="text-base font-semibold text-navy">
            Ingredients ({recipe.ingredients.length})
          </h2>
          <ul className="mt-3 divide-y divide-line">
            {recipe.ingredients.map((ing, i) => (
              <li key={i} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span
                    className={[
                      'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                      ing.in_fridge
                        ? 'bg-forest-soft text-forest-soft-ink'
                        : 'bg-primary-soft text-primary-soft-ink',
                    ].join(' ')}
                    aria-label={ing.in_fridge ? 'In fridge' : 'Missing'}
                  >
                    {ing.in_fridge ? <Check size={12} /> : <X size={12} />}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium text-ink">
                      {ing.name}
                      {ing.optional && (
                        <span className="ml-1.5 text-xs font-normal text-muted">(optional)</span>
                      )}
                    </p>
                    <p className="text-xs text-muted">
                      {ing.in_fridge ? 'Have' : 'Missing'}
                      {(ing.quantity != null && ing.quantity > 0) || ing.unit
                        ? ` · ${ing.quantity != null && ing.quantity > 0 ? ing.quantity : ''}${
                            ing.quantity != null && ing.quantity > 0 && ing.unit ? ' ' : ''
                          }${ing.unit ?? ''}`
                        : ''}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        {/* Numbered Steps */}
        <Card className="p-5 lg:col-span-3">
          <h2 className="text-base font-semibold text-navy">
            Steps ({recipe.steps.length})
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
