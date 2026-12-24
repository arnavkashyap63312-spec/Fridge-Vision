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
      <img
        src={src}
        alt=""
        className={[IMG_SIZES[size], 'object-contain select-none'].join(' ')}
        loading="lazy"
        draggable={false}
        onError={() => {
          if (showSpecific) {
            setFailedPrimary(resolvedKey)
          } else if (showCategory) {
            setFailedCategory(categoryUrl)
          }
        }}
      />
    </div>
  )
}
