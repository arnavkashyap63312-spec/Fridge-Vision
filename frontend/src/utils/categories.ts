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
import i18n from '../i18n'

const CATEGORY_SET = new Set<string>(CATEGORIES)

const CATEGORY_LABEL_KEYS: Record<AllowedCategory, string> = {
  Dairy: 'categoriesUi.dairy',
  Produce: 'categoriesUi.produce',
  Meat: 'categoriesUi.meat',
  Bakery: 'categoriesUi.bakery',
  Pantry: 'categoriesUi.pantry',
  Beverage: 'categoriesUi.beverage',
  Other: 'categoriesUi.other',
}

export function getCategoryLabel(cat?: string | null): string {
  return i18n.t(CATEGORY_LABEL_KEYS[normalizeCategory(cat)])
}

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
