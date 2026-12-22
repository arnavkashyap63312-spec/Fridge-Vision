const IRREGULAR_SINGULAR: Record<string, string> = {
  items: 'item',
  cartons: 'carton',
  bottles: 'bottle',
  cans: 'can',
  jars: 'jar',
  bags: 'bag',
  boxes: 'box',
  bunches: 'bunch',
  cloves: 'clove',
  loaves: 'loaf',
  slices: 'slice',
  packs: 'pack',
  packages: 'package',
  tubs: 'tub',
  cups: 'cup',
  tbsp: 'tbsp',
  tsp: 'tsp',
  lbs: 'lb',
  gallons: 'gallon',
  quarts: 'quart',
  pints: 'pint',
  heads: 'head',
  stalks: 'stalk',
  pieces: 'piece',
  pcs: 'pc',
}

export function formatQuantity(quantity: number): string {
  if (!Number.isFinite(quantity)) return String(quantity)
  return Number.isInteger(quantity) ? String(quantity) : String(parseFloat(quantity.toFixed(3)))
}

export function formatUnit(quantity: number, unit: string): string {
  const cleaned = (unit || '').trim()
  if (!cleaned) return ''
  if (Math.abs(quantity - 1) > 1e-6) return cleaned
  const lower = cleaned.toLowerCase()
  if (IRREGULAR_SINGULAR[lower]) return IRREGULAR_SINGULAR[lower]
  return cleaned
}

export function formatQuantityUnit(quantity: number, unit: string): string {
  const q = formatQuantity(quantity)
  const u = formatUnit(quantity, unit)
  return u ? `${q} ${u}` : q
}
