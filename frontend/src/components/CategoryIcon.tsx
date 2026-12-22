import {
  Apple,
  Beef,
  Coffee,
  Croissant,
  Milk,
  Package,
  Wheat,
} from 'lucide-react'
import { normalizeCategory } from '../utils/categories'

interface Props {
  category?: string | null
  size?: number
  strokeWidth?: number
  className?: string
}

export default function CategoryIcon({
  category,
  size = 16,
  strokeWidth = 1.75,
  className,
}: Props) {
  switch (normalizeCategory(category)) {
    case 'Dairy':
      return <Milk size={size} strokeWidth={strokeWidth} className={className} />
    case 'Produce':
      return <Apple size={size} strokeWidth={strokeWidth} className={className} />
    case 'Meat':
      return <Beef size={size} strokeWidth={strokeWidth} className={className} />
    case 'Bakery':
      return <Croissant size={size} strokeWidth={strokeWidth} className={className} />
    case 'Pantry':
      return <Wheat size={size} strokeWidth={strokeWidth} className={className} />
    case 'Beverage':
      return <Coffee size={size} strokeWidth={strokeWidth} className={className} />
    case 'Other':
    default:
      return <Package size={size} strokeWidth={strokeWidth} className={className} />
  }
}
