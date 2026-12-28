import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, Search, Sparkles, X } from 'lucide-react'
import {
  FOOD_ICONS,
  getCategoryIconUrl,
  getFoodIconUrl,
  resolveFoodIconKey,
} from '../utils/foodIcons'
import { getCategoryLabel, normalizeCategory } from '../utils/categories'
import FoodIcon from './FoodIcon'

interface Props {
  itemName: string
  category: string
  value: string | null | undefined
  onChange: (nextKey: string | null) => void
}

export default function IconPicker({ itemName, category, value, onChange }: Props) {
  const { t, i18n } = useTranslation()
  const language = i18n.language
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const autoKey = resolveFoodIconKey(itemName, null)
  const effectiveKey = value ?? autoKey
  const selectedLabel = useMemo(() => {
    if (!value) {
      if (autoKey) {
        const entry = FOOD_ICONS.find((i) => i.key === autoKey)
        return i18n.t('iconPicker.autoWithEntry', {
          label: entry
            ? i18n.t('iconPicker.foodIcons.' + entry.key, { defaultValue: entry.label })
            : autoKey,
        })
      }
      return i18n.t('iconPicker.autoWithCategory', {
        category: getCategoryLabel(normalizeCategory(category)),
      })
    }
    const selected = FOOD_ICONS.find((i) => i.key === value)
    return selected
      ? i18n.t('iconPicker.foodIcons.' + selected.key, { defaultValue: selected.label })
      : value
  }, [value, autoKey, category, i18n, language])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return FOOD_ICONS
    return FOOD_ICONS.filter((entry) => {
      const translatedLabel = i18n.t('iconPicker.foodIcons.' + entry.key, {
        defaultValue: entry.label,
      })
      return (
        translatedLabel.toLowerCase().includes(q) ||
        entry.label.toLowerCase().includes(q) ||
        entry.key.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.keywords.some((kw) => kw.includes(q))
      )
    })
  }, [query, i18n, language])

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted">{t('iconPicker.itemIcon')}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-xs font-medium text-navy hover:underline cursor-pointer"
          >
            {t('iconPicker.resetToAuto')}
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 rounded-[12px] border border-line bg-surface px-3 py-2 text-left transition-colors hover:bg-surface-hover cursor-pointer"
        aria-expanded={open}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <FoodIcon itemName={itemName} category={category} iconKey={value} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{selectedLabel}</p>
            <p className="text-xs text-muted">
              {open ? t('iconPicker.clickToClose') : t('iconPicker.tapToChoose')}
            </p>
          </div>
        </div>
        <ChevronDown
          size={16}
          className={`shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="animate-fade-in rounded-[12px] border border-line bg-bg/60 p-3 space-y-2.5">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('iconPicker.searchPlaceholder')}
              className="w-full rounded-[10px] border border-line bg-surface py-1.5 pl-8 pr-8 text-xs text-ink placeholder:text-muted focus:border-navy focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink cursor-pointer"
                aria-label={t('iconPicker.clearSearch')}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="grid max-h-48 grid-cols-5 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-6">
            {/* Auto / Neutral option */}
            <button
              type="button"
              onClick={() => {
                onChange(null)
                setOpen(false)
              }}
              title={t('iconPicker.autoTitle')}
              className={[
                'flex flex-col items-center justify-center gap-1 rounded-[10px] border p-1.5 text-[10px] font-medium transition-colors cursor-pointer',
                !value
                  ? 'border-primary bg-primary-soft text-primary-soft-ink'
                  : 'border-line bg-surface text-muted hover:bg-surface-hover hover:text-ink',
              ].join(' ')}
            >
              {autoKey ? (
                <Sparkles size={16} />
              ) : (
                <img
                  src={getCategoryIconUrl(category)}
                  alt=""
                  className="h-4 w-4 object-contain"
                  loading="lazy"
                />
              )}
              <span className="truncate w-full text-center">{t('iconPicker.autoLabel')}</span>
            </button>

            {filtered.map((entry) => {
              const label = i18n.t('iconPicker.foodIcons.' + entry.key, {
                defaultValue: entry.label,
              })
              const selected = effectiveKey === entry.key && Boolean(value)
              return (
                <button
                  key={entry.key}
                  type="button"
                  title={label}
                  onClick={() => {
                    onChange(entry.key)
                    setOpen(false)
                  }}
                  className={[
                    'flex flex-col items-center justify-center gap-1 rounded-[10px] border p-1.5 text-[10px] transition-colors cursor-pointer',
                    selected
                      ? 'border-primary bg-primary-soft text-primary-soft-ink font-semibold'
                      : 'border-line bg-surface text-muted hover:border-line-strong hover:bg-surface-hover hover:text-ink',
                  ].join(' ')}
                >
                  <img
                    src={getFoodIconUrl(entry.key)}
                    alt={label}
                    className="h-6 w-6 object-contain"
                    loading="lazy"
                  />
                  <span className="truncate w-full text-center">{label}</span>
                </button>
              )
            })}
          </div>
          {filtered.length === 0 && (
            <p className="py-2 text-center text-xs text-muted">{t('iconPicker.noMatch', { query })}</p>
          )}
        </div>
      )}
    </div>
  )
}
