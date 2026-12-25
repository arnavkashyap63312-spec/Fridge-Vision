import { useState } from 'react'
import { getCategoryIconUrl, getFoodIconUrl, resolveFoodIconKey } from '../utils/foodIcons'

interface Props {
  itemName: string
  category?: string | null
  iconKey?: string | null
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

const CONTAINER_SIZES = {
  sm: 'h-8 w-8 rounded-[10px]',
  md: 'h-10 w-10 rounded-[12px]',
  lg: 'h-12 w-12 rounded-[14px]',
  xl: 'h-14 w-14 rounded-[16px]',
}

const IMG_SIZES = {
  sm: 'h-5 w-5',
  md: 'h-6 w-6',
  lg: 'h-7 w-7',
  xl: 'h-9 w-9',
}

export default function FoodIcon({
  itemName,
  category,
  iconKey,
  size = 'md',
  className = '',
}: Props) {
  const resolvedKey = resolveFoodIconKey(itemName, iconKey)
  const categoryUrl = getCategoryIconUrl(category)
  const [failedPrimary, setFailedPrimary] = useState<string | null>(null)
  const [failedCategory, setFailedCategory] = useState<string | null>(null)
  const [failedGeneric, setFailedGeneric] = useState(false)

  const specificUrl = resolvedKey ? getFoodIconUrl(resolvedKey) : null
  const showSpecific = Boolean(specificUrl && failedPrimary !== resolvedKey)
  const showCategory = !showSpecific && failedCategory !== categoryUrl

  let src = getFoodIconUrl('category_other')
  if (showSpecific && specificUrl) {
    src = specificUrl
  } else if (showCategory) {
    src = categoryUrl
  }

  return (
    <div
      className={[
        'inline-flex shrink-0 items-center justify-center border border-line bg-surface-subtle/70',
        CONTAINER_SIZES[size],
        className,
      ].join(' ')}
      aria-hidden="true"
    >
      {failedGeneric ? (
        <svg className={IMG_SIZES[size]} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M5 11 16 5l11 6v14l-11 5-11-5V11Z" fill="#FCD53F" />
          <path d="M5 11 16 5l11 6-11 6-11-6Z" fill="#FFB02E" />
          <path d="M16 17v13M11 14v3M21 14v3" stroke="#A85B2C" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      ) : (
        <img
          key={src}
          src={src}
          alt=""
          className={[IMG_SIZES[size], 'fv-food-image object-contain select-none'].join(' ')}
          loading="lazy"
          draggable={false}
          onError={() => {
            if (showSpecific && resolvedKey) {
              setFailedPrimary(resolvedKey)
            } else if (showCategory && categoryUrl !== getFoodIconUrl('category_other')) {
              setFailedCategory(categoryUrl)
            } else {
              setFailedGeneric(true)
            }
          }}
        />
      )}
    </div>
  )
}
