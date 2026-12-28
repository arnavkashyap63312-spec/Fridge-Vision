import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Recipe } from '../api/types'
import RecipePlaceholder from './RecipePlaceholder'

interface Props {
  recipe: Recipe
  aspectClass?: string
  roundedClass?: string
  showCredit?: boolean
}

export default function RecipeImage({
  recipe,
  aspectClass = 'aspect-[16/10]',
  roundedClass = 'rounded-[14px]',
  showCredit = false,
}: Props) {
  const { t } = useTranslation()
  const imageUrl = recipe.image_url && recipe.image_url !== 'string' ? recipe.image_url : null
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null)
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null)

  const hasValidUrl = Boolean(imageUrl && brokenUrl !== imageUrl)
  const imgLoaded = Boolean(imageUrl && loadedUrl === imageUrl)
  const showCreditLink =
    showCredit && hasValidUrl && imgLoaded && Boolean(recipe.image_credit_url)

  return (
    <div
      className={[
        'relative w-full overflow-hidden border border-line bg-surface-subtle/80',
        aspectClass,
        roundedClass,
      ].join(' ')}
    >
      {hasValidUrl && (
        <img
          key={imageUrl}
          src={imageUrl!}
          alt={recipe.title}
          onLoad={() => imageUrl && setLoadedUrl(imageUrl)}
          onError={() => imageUrl && setBrokenUrl(imageUrl)}
          className={[
            'h-full w-full object-cover transition-opacity duration-300',
            imgLoaded ? 'opacity-100' : 'opacity-0',
          ].join(' ')}
          loading="lazy"
        />
      )}

      {(!hasValidUrl || !imgLoaded) && (
        <div className="absolute inset-0">
          <RecipePlaceholder />
        </div>
      )}

      {showCreditLink && recipe.image_credit_url && (
        <a
          href={recipe.image_credit_url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-2 right-2 z-10 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-medium leading-none text-white backdrop-blur-sm transition-colors hover:bg-black/70"
        >
          {t('recipeImage.credit')}
        </a>
      )}
    </div>
  )
}
