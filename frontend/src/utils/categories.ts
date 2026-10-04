export function getCategoryIcon(cat: string): string {
  const normalized = cat.toLowerCase()
  if (normalized.includes('dairy')) return '🥛'
  if (normalized.includes('produce') || normalized.includes('vegetable') || normalized.includes('fruit')) return '🥦'
  if (normalized.includes('meat') || normalized.includes('poultry') || normalized.includes('seafood') || normalized.includes('fish')) return '🥩'
  if (normalized.includes('bake') || normalized.includes('bread')) return '🍞'
  if (normalized.includes('pantry') || normalized.includes('grain') || normalized.includes('can')) return '🥫'
  if (normalized.includes('beverage') || normalized.includes('drink')) return '🥤'
  if (normalized.includes('snack')) return '🍿'
  if (normalized.includes('frozen')) return '🧊'
  return '🍽️'
}
