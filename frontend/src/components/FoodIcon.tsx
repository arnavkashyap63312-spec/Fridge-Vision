import { useState } from 'react'
import CategoryIcon from './CategoryIcon'
import { getFoodIconUrl, resolveFoodIconKey } from '../utils/foodIcons'

interface Props {
  itemName: string
  category?: string | null
  iconKey?: string | null
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const CONTAINER_SIZES = {
  sm: 'h-8 w-8 rounded-[10px]',
  md: 'h-10 w-10 rounded-[12px]',
  lg: 'h-12 w-12 rounded-[14px]',
}

const IMG_SIZES = {
  sm: 'h-5 w-5',
  md: 'h-6 w-6',
  lg: 'h-7 w-7',
}

const LUCIDE_SIZES = {
  sm: 15,
  md: 18,
  lg: 22,
}

export default function FoodIcon({
  itemName,
  category,
  iconKey,
  size = 'md',
  className = '',
}: Props) {
  const resolvedKey = resolveFoodIconKey(itemName, iconKey)
  const [failedKey, setFailedKey] = useState<string | null>(null)

  const showImage = resolvedKey && failedKey !== resolvedKey

  return (
    <div
      className={[
        'inline-flex shrink-0 items-center justify-center border border-line bg-surface-subtle/70',
        CONTAINER_SIZES[size],
        className,
      ].join(' ')}
      aria-hidden="true"
    >
      {showImage ? (
        <img
          src={getFoodIconUrl(resolvedKey)}
          alt=""
          className={[IMG_SIZES[size], 'object-contain select-none'].join(' ')}
          loading="lazy"
          draggable={false}
          onError={() => setFailedKey(resolvedKey)}
        />
      ) : (
        <CategoryIcon
          category={category}
          size={LUCIDE_SIZES[size]}
          strokeWidth={1.75}
          className="text-muted"
        />
      )}
    </div>
  )
}
