import {
  Apple,
  Beef,
  Coffee,
  Croissant,
  Milk,
  Package,
  Wheat,
  type LucideIcon,
} from 'lucide-react'
import { CATEGORIES, type AllowedCategory } from '../api/types'

const CATEGORY_SET = new Set<string>(CATEGORIES)

export function normalizeCategory(cat?: string | null): AllowedCategory {
  const trimmed = (cat ?? '').trim()
  if (!trimmed || trimmed.toLowerCase() === 'string') return 'Other'
  const match = CATEGORIES.find((c) => c.toLowerCase() === trimmed.toLowerCase())
  return match ?? 'Other'
}

export function isValidCategory(cat?: string | null): boolean {
  const trimmed = (cat ?? '').trim()
  return Boolean(trimmed) && CATEGORY_SET.has(normalizeCategory(trimmed))
}

export function getCategoryIconComponent(cat?: string | null): LucideIcon {
  switch (normalizeCategory(cat)) {
    case 'Dairy':
      return Milk
    case 'Produce':
      return Apple
    case 'Meat':
      return Beef
    case 'Bakery':
      return Croissant
    case 'Pantry':
      return Wheat
    case 'Beverage':
      return Coffee
    case 'Other':
    default:
      return Package
  }
}
