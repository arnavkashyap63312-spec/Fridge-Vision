import i18n from '../i18n'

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

export function formatInventoryDisplay(
  quantity: number,
  unit: string,
  packageSizeQuantity?: number | null,
  packageSizeUnit?: string | null,
): { primary: string; secondary: string | null } {
  const hasPkg =
    typeof packageSizeQuantity === 'number' &&
    Number.isFinite(packageSizeQuantity) &&
    packageSizeQuantity > 0 &&
    typeof packageSizeUnit === 'string' &&
    packageSizeUnit.trim() !== ''

  if (hasPkg) {
    const rawInner = quantity * packageSizeQuantity
    const inner = Math.abs(rawInner - Math.round(rawInner)) <= 1e-3 ? Math.round(rawInner) : rawInner
    const innerLabel = formatQuantityUnit(inner, packageSizeUnit)
    const containerLabel = formatQuantityUnit(quantity, unit)
    if (Math.abs(quantity - Math.round(quantity)) > 1e-3) {
      return { primary: i18n.t('formatUi.left', { quantity: innerLabel }), secondary: containerLabel }
    }
    return { primary: containerLabel, secondary: innerLabel }
  }

  return { primary: formatQuantityUnit(quantity, unit), secondary: null }
}

export const SUPPORTED_UNITS = [
  'tsp',
  'tbsp',
  'fl oz',
  'cups',
  'pints',
  'quarts',
  'gallons',
  'ml',
  'L',
  'g',
  'kg',
  'oz',
  'lb',
  'eggs',
  'slices',
  'sticks',
  'cans',
  'dozens',
] as const

const dateFormatCache = new Map<string, Intl.DateTimeFormat>()
const numberFormatCache = new Map<string, Intl.NumberFormat>()

function currentLocale(): string {
  const lang = i18n.language || 'en'
  if (lang === 'zh') return 'zh-CN'
  if (lang === 'hi') return 'hi-IN'
  if (lang === 'es') return 'es-ES'
  if (lang === 'fr') return 'fr-FR'
  return 'en-US'
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return ''
  const d = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(d.getTime())) return String(value)
  const locale = currentLocale()
  let fmt = dateFormatCache.get(locale)
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' })
    dateFormatCache.set(locale, fmt)
  }
  return fmt.format(d)
}

export function formatNumber(value: number): string {
  const locale = currentLocale()
  let fmt = numberFormatCache.get(locale)
  if (!fmt) {
    fmt = new Intl.NumberFormat(locale)
    numberFormatCache.set(locale, fmt)
  }
  return fmt.format(value)
}

