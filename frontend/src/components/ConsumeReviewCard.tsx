import { useState, type ReactNode } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  HelpCircle,
  Info,
  Loader2,
  Package,
  SearchX,
  Sparkles,
  Trash2,
} from 'lucide-react'
import {
  SUPPORTED_UNITS,
  formatDate,
  formatInventoryDisplay,
  formatQuantity,
  formatQuantityUnit,
  formatUnit,
} from '../utils/format'
import { useTranslation } from 'react-i18next'
import FoodIcon from './FoodIcon'
import { Button, Card, inputClassName, selectClassName } from './ui'

export interface ConsumeEntryItem {
  id: string
  name: string
  category: string
  iconKey: string | null
  unit: string
  quantity: number
  expirationDate: string | null
  packageSizeQuantity: number | null
  packageSizeUnit: string | null
}

export interface ConsumeReviewEntry {
  localId: string
  spokenText: string
  itemId: string | null
  fallbackItem: ConsumeEntryItem | null
  amountInput: string
  unitInput: string
  // Computed deterministically by the backend unit converter (in item's stored unit)
  convertedAmount: number | null
  quantityAfter: number | null
  displayUnit: string | null
  displayBefore: string | null
  displayAmount: string | null
  displayAfter: string | null
  needsPackageSize: boolean
  needsConversion: boolean
  suggestedPackageUnit: string | null
  clarification: string | null
  unsure: boolean
  alternativeItemIds: string[]
  suggestedItemId: string | null
  suggestionReason: string | null
}

export interface ConsumeRow {
  entry: ConsumeReviewEntry
  item: ConsumeEntryItem | null
  amount: number | null
  convertedAmount: number | null
  amountError: string | null
  overflowError: string | null
  ready: boolean
  included: boolean
  remaining: number | null
  displayBefore: string | null
  displayAfter: string | null
  question: string | null
  suggested: ConsumeEntryItem | null
  suggestionReason: string | null
  alternatives: ConsumeEntryItem[]
}

interface Props {
  row: ConsumeRow
  pickerItems: ConsumeEntryItem[]
  onPick: (localId: string, itemId: string | null) => void
  onAmount: (localId: string, value: string) => void
  onUnitChange: (localId: string, unit: string) => void
  onSavePackageSize: (
    localId: string,
    itemId: string,
    pkgQty: number,
    pkgUnit: string,
  ) => Promise<void>
  onRemove: (localId: string) => void
  showFridgeCheck: boolean
  onToggleIncluded: (localId: string) => void
}

function lowerFirst(text: string): string {
  return text ? text.charAt(0).toLowerCase() + text.slice(1) : text
}

function QuickAmountButton({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={[
        'inline-flex min-h-8 cursor-pointer items-center rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
        disabled
          ? 'cursor-not-allowed opacity-40'
          : active
            ? 'border-primary bg-primary-soft font-semibold text-primary-soft-ink'
            : 'border-line bg-surface text-muted hover:border-line-strong hover:bg-surface-hover hover:text-ink',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

const REMOVE_BUTTON_CLASS =
  'shrink-0 rounded-[10px] p-2 text-muted transition-colors hover:bg-urgent-soft hover:text-urgent-soft-ink cursor-pointer'

export default function ConsumeReviewCard({
  row,
  pickerItems,
  onPick,
  onAmount,
  onUnitChange,
  onSavePackageSize,
  onRemove,
  showFridgeCheck,
  onToggleIncluded,
}: Props) {
  const { t } = useTranslation()
  const { entry, item } = row
  const optionLabel = (option: ConsumeEntryItem): string => {
    const display = formatInventoryDisplay(
      option.quantity,
      option.unit,
      option.packageSizeQuantity,
      option.packageSizeUnit,
    )
    const quantity = display.secondary
      ? `${display.primary} (${display.secondary})`
      : display.primary
    return option.expirationDate
      ? t('consumeReview.optionLabelWithExpiry', {
          name: option.name,
          quantity,
          date: formatDate(option.expirationDate),
        })
      : t('consumeReview.optionLabel', { name: option.name, quantity })
  }
  const selectId = `consume-item-${entry.localId}`
  const amountId = `consume-amount-${entry.localId}`
  const unitId = `consume-unit-${entry.localId}`

  const [pkgQtyInput, setPkgQtyInput] = useState('')
  const [pkgUnitInput, setPkgUnitInput] = useState(
    entry.suggestedPackageUnit || entry.unitInput || '',
  )
  const [savingPkg, setSavingPkg] = useState(false)
  const [pkgError, setPkgError] = useState<string | null>(null)

  const chevron = (
    <ChevronDown
      size={15}
      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
      aria-hidden="true"
    />
  )

  if (!item) {
    return (
      <Card className="animate-fade-in border-dashed p-4">
        <div className="flex items-start gap-3">
          <span
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-dashed border-line-strong bg-bg text-muted"
            aria-hidden="true"
          >
            <SearchX size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="text-sm font-semibold text-navy">
                {t('consumeReview.notFound')}
              </p>
              <span className="inline-flex items-center whitespace-nowrap rounded-full border border-neutral-border bg-neutral-soft px-2 py-0.5 text-[10.5px] font-medium text-neutral-soft-ink">
                {t('consumeReview.notInYourFridge')}
              </span>
            </div>
            <p className="mt-0.5 break-words text-xs text-muted">
              {t('consumeReview.youSaid', { text: entry.spokenText })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRemove(entry.localId)}
            aria-label={t('consumeReview.removeFromMealAria', {
              name: entry.spokenText,
            })}
            title={t('consumeReview.removeFromMeal')}
            data-sound="delete"
            className={REMOVE_BUTTON_CLASS}
          >
            <Trash2 size={16} />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-muted">
          {t('consumeReview.notFoundExplanation')}
        </p>

        <label htmlFor={selectId} className="mt-3 block">
          <span className="mb-1 block text-[11px] font-medium text-muted">
            {t('consumeReview.pickItemInstead')}
          </span>
          <div className="relative">
            <select
              id={selectId}
              className={`${selectClassName} appearance-none pr-9`}
              value=""
              onChange={(event) => {
                if (event.target.value) onPick(entry.localId, event.target.value)
              }}
            >
              <option value="">{t('consumeReview.notInFridgeOption')}</option>
              {pickerItems.map((option) => (
                <option key={option.id} value={option.id}>
                  {optionLabel(option)}
                </option>
              ))}
            </select>
            {chevron}
          </div>
        </label>
      </Card>
    )
  }

  const invDisplay = formatInventoryDisplay(
    item.quantity,
    item.unit,
    item.packageSizeQuantity,
    item.packageSizeUnit,
  )
  const fallbackBeforeLabel = invDisplay.primary
  const beforeLabel = row.displayBefore ?? fallbackBeforeLabel
  const half = Math.round((item.quantity / 2) * 100) / 100
  const counted = row.included && row.ready
  const willRemove = counted && row.remaining !== null && row.remaining <= 0
  const afterLabel = counted
    ? row.displayAfter ??
      (row.remaining !== null ? formatQuantityUnit(row.remaining, item.unit) : '—')
    : '—'
  const hasError = Boolean(row.amountError || row.overflowError)
  const suggestedIsSelected = row.suggested !== null && row.suggested.id === item.id
  const activeUnit = entry.unitInput || item.unit

  // Build unit options without duplicates
  const unitOptions: string[] = []
  for (const candidate of [
    item.unit,
    item.packageSizeUnit ?? '',
    entry.unitInput,
    ...SUPPORTED_UNITS,
  ]) {
    const clean = candidate.trim()
    if (clean && !unitOptions.some((existing) => existing.toLowerCase() === clean.toLowerCase())) {
      unitOptions.push(clean)
    }
  }

  const handleSavePkg = async () => {
    const parsedQty = Number(pkgQtyInput)
    const cleanUnit = (pkgUnitInput || entry.suggestedPackageUnit || '').trim()
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      setPkgError(t('consumeReview.packageErrorNumber'))
      return
    }
    if (!cleanUnit) {
      setPkgError(t('consumeReview.packageErrorUnit'))
      return
    }
    setSavingPkg(true)
    setPkgError(null)
    try {
      await onSavePackageSize(entry.localId, item.id, parsedQty, cleanUnit)
    } catch (err) {
      setPkgError(
        (err as Error).message || t('consumeReview.packageErrorSave'),
      )
    } finally {
      setSavingPkg(false)
    }
  }

  return (
    <Card className="animate-fade-in p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <FoodIcon itemName={item.name} category={item.category} iconKey={item.iconKey} size="md" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="break-words text-sm font-semibold text-navy">{item.name}</p>
            {!row.included ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-neutral-border bg-neutral-soft px-2 py-0.5 text-[10.5px] font-medium text-neutral-soft-ink">
                <Info size={11} />
                {t('consumeReview.outsideTheFridge')}
              </span>
            ) : hasError ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-urgent-border bg-urgent-soft px-2 py-0.5 text-[10.5px] font-medium text-urgent-soft-ink">
                <AlertCircle size={11} />
                {t('consumeReview.checkAmount')}
              </span>
            ) : entry.needsPackageSize ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-soon-border bg-soon-soft px-2 py-0.5 text-[10.5px] font-medium text-soon-soft-ink">
                <Package size={11} />
                {t('consumeReview.needsPackageSize')}
              </span>
            ) : row.ready && willRemove ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-primary-border bg-primary-soft px-2 py-0.5 text-[10.5px] font-medium text-primary-soft-ink">
                <Check size={11} />
                {t('consumeReview.usesItAll')}
              </span>
            ) : row.ready ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-forest-border bg-forest-soft px-2 py-0.5 text-[10.5px] font-medium text-forest-soft-ink">
                <Check size={11} />
                {t('consumeReview.ready')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-soon-border bg-soon-soft px-2 py-0.5 text-[10.5px] font-medium text-soon-soft-ink">
                <HelpCircle size={11} />
                {t('consumeReview.needsAmount')}
              </span>
            )}
            {showFridgeCheck && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-ink">
                <input
                  type="checkbox"
                  checked={row.included}
                  onChange={() => onToggleIncluded(entry.localId)}
                  aria-label={t('consumeReview.cameFromMyFridgeAria', {
                    name: item.name,
                  })}
                  className="h-3.5 w-3.5 cursor-pointer rounded border-line-strong accent-[var(--primary)]"
                />
                {t('consumeReview.fromMyFridge')}
              </label>
            )}
          </div>
          <p className="mt-0.5 break-words text-xs text-muted">
            {t('consumeReview.youSaid', { text: entry.spokenText })}
            {item.packageSizeQuantity && item.packageSizeUnit && (
              <span className="ml-1.5 text-[11px] opacity-80">
                {t('consumeReview.packageEquivalent', {
                  unit: formatUnit(1, item.unit),
                  package: formatQuantityUnit(
                    item.packageSizeQuantity,
                    item.packageSizeUnit,
                  ),
                })}
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onRemove(entry.localId)}
          aria-label={t('consumeReview.removeItemAria', { name: item.name })}
          title={t('consumeReview.removeFromMeal')}
          data-sound="delete"
          className={REMOVE_BUTTON_CLASS}
        >
          <Trash2 size={16} />
        </button>
      </div>

      <div className="mt-3 space-y-3">
        <label htmlFor={selectId} className="block">
          <span className="mb-1 block text-[11px] font-medium text-muted">
            {t('consumeReview.matchedItem')}
          </span>
          <div className="relative">
            <select
              id={selectId}
              className={`${selectClassName} appearance-none pr-9`}
              value={item.id}
              onChange={(event) => onPick(entry.localId, event.target.value)}
            >
              {!pickerItems.some((option) => option.id === item.id) && (
                <option value={item.id}>{optionLabel(item)}</option>
              )}
              {pickerItems.map((option) => (
                <option key={option.id} value={option.id}>
                  {optionLabel(option)}
                </option>
              ))}
            </select>
            {chevron}
          </div>
        </label>

        {(row.suggested || row.alternatives.length > 0) && (
          <div className="rounded-[12px] border border-line bg-bg/60 px-3 py-2.5">
            {row.suggested && (
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11.5px] leading-relaxed text-muted">
                <Sparkles size={13} className="shrink-0 text-primary-soft-ink" aria-hidden="true" />
                {suggestedIsSelected ? (
                  <span>
                    {t('consumeReview.suggestionSelected', {
                      name: row.suggested.name,
                      reason: row.suggestionReason
                        ? t('consumeReview.suggestionReasonSuffix', {
                            reason: lowerFirst(row.suggestionReason),
                          })
                        : '',
                    })}
                  </span>
                ) : (
                  <>
                    <span>
                      {t('consumeReview.suggestionLabel', {
                        name: row.suggested.name,
                        reason: row.suggestionReason
                          ? t('consumeReview.suggestionReasonSuffix', {
                              reason: lowerFirst(row.suggestionReason),
                            })
                          : '',
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => onPick(entry.localId, row.suggested!.id)}
                      className="cursor-pointer rounded-full border border-primary-border bg-primary-soft px-2 py-0.5 text-[10.5px] font-semibold text-primary-soft-ink transition-colors hover:brightness-95"
                    >
                      {t('consumeReview.useSuggestion')}
                    </button>
                  </>
                )}
              </div>
            )}

            {row.alternatives.length > 0 && (
              <div
                className={[
                  'flex flex-wrap items-center gap-1.5',
                  row.suggested ? 'mt-1.5' : '',
                ].join(' ')}
              >
                <span className="text-[10.5px] font-medium uppercase tracking-[0.05em] text-muted">
                  {row.suggested && !suggestedIsSelected
                    ? t('consumeReview.otherMatches')
                    : t('consumeReview.switchTo')}
                </span>
                {row.alternatives.map((alternative) => (
                  <button
                    key={alternative.id}
                    type="button"
                    onClick={() => onPick(entry.localId, alternative.id)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink transition-colors hover:border-primary-border hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/30"
                  >
                    <span>{alternative.name}</span>
                    {alternative.expirationDate && (
                      <span className="text-[10px] text-muted">
                        · {formatDate(alternative.expirationDate)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Inline package size prompt when package size is unknown */}
        {entry.needsPackageSize && (
          <div className="rounded-[12px] border border-soon-border bg-soon-soft px-3.5 py-3 text-xs text-soon-soft-ink">
            <div className="flex items-start gap-2">
              <Package size={15} className="mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <p className="font-medium">
                  {entry.clarification ||
                    t('consumeReview.packagePrompt', {
                      packageUnit: entry.suggestedPackageUnit || activeUnit,
                      unit: formatUnit(1, item.unit),
                      name: item.name,
                    })}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium">
                    {t('consumeReview.oneUnitEquals', {
                      unit: formatUnit(1, item.unit),
                    })}
                  </span>
                  <input
                    type="number"
                    min="0.001"
                    step="any"
                    placeholder={t('consumeReview.packageCountPlaceholder')}
                    aria-label={t('consumeReview.packageCountAria')}
                    value={pkgQtyInput}
                    onChange={(e) => {
                      setPkgQtyInput(e.target.value)
                      if (pkgError) setPkgError(null)
                    }}
                    className="w-20 rounded-[10px] border border-soon-border bg-surface px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-navy/25"
                  />
                  <input
                    type="text"
                    placeholder={t('consumeReview.packageUnitPlaceholder')}
                    aria-label={t('consumeReview.packageUnitAria')}
                    value={pkgUnitInput}
                    onChange={(e) => {
                      setPkgUnitInput(e.target.value)
                      if (pkgError) setPkgError(null)
                    }}
                    className="w-24 rounded-[10px] border border-soon-border bg-surface px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-navy/25"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    disabled={savingPkg}
                    onClick={() => void handleSavePkg()}
                  >
                    {savingPkg ? (
                      <>
                        <Loader2 size={12} className="animate-spin" />
                        <span>{t('consumeReview.saving')}</span>
                      </>
                    ) : (
                      <span>{t('consumeReview.saveAndApply')}</span>
                    )}
                  </Button>
                </div>
                {pkgError && <p className="text-[11px] font-medium text-urgent-soft-ink">{pkgError}</p>}
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div>
            <label
              htmlFor={amountId}
              className="mb-1 block text-[11px] font-medium text-muted"
            >
              {t('consumeReview.amountEaten')}
            </label>
            <div className="flex items-center gap-2">
              <input
                id={amountId}
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                placeholder={t('consumeReview.amountPlaceholder')}
                value={entry.amountInput}
                onChange={(event) => onAmount(entry.localId, event.target.value)}
                disabled={!row.included}
                aria-invalid={hasError}
                className={`${inputClassName} min-w-0 flex-1 disabled:opacity-50`}
              />
              <div className="relative shrink-0">
                <select
                  id={unitId}
                  aria-label={t('consumeReview.unitAria', { name: item.name })}
                  value={activeUnit}
                  onChange={(event) => onUnitChange(entry.localId, event.target.value)}
                  disabled={!row.included}
                  className={`${selectClassName} appearance-none pr-8 min-h-[42px] disabled:opacity-50`}
                >
                  {unitOptions.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
                {chevron}
              </div>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {item.quantity > 1 && (
                <QuickAmountButton
                  disabled={!row.included}
                  active={
                    activeUnit.toLowerCase() === item.unit.toLowerCase() &&
                    row.amount !== null &&
                    Math.abs(row.amount - 1) < 1e-6
                  }
                  onClick={() => {
                    onUnitChange(entry.localId, item.unit)
                    onAmount(entry.localId, '1')
                  }}
                >
                  1 {formatUnit(1, item.unit)}
                </QuickAmountButton>
              )}
              {item.quantity > 2 && (
                <QuickAmountButton
                  disabled={!row.included}
                  active={
                    activeUnit.toLowerCase() === item.unit.toLowerCase() &&
                    row.amount !== null &&
                    Math.abs(row.amount - half) < 1e-6
                  }
                  onClick={() => {
                    onUnitChange(entry.localId, item.unit)
                    onAmount(entry.localId, formatQuantity(half))
                  }}
                >
                  {t('consumeReview.halfQuick', {
                    amount: formatQuantityUnit(half, item.unit),
                  })}
                </QuickAmountButton>
              )}
              <QuickAmountButton
                disabled={!row.included}
                active={
                  activeUnit.toLowerCase() === item.unit.toLowerCase() &&
                  row.amount !== null &&
                  Math.abs(row.amount - item.quantity) < 1e-6
                }
                onClick={() => {
                  onUnitChange(entry.localId, item.unit)
                  onAmount(entry.localId, formatQuantity(item.quantity))
                }}
              >
                {t('consumeReview.allQuick', { amount: fallbackBeforeLabel })}
              </QuickAmountButton>
            </div>
          </div>

          <div
            className="flex items-center justify-between gap-3 rounded-[12px] border border-line bg-bg/70 px-3.5 py-2.5 sm:justify-start"
            aria-live="polite"
          >
            <div>
              <span className="block text-[10px] font-medium uppercase tracking-[0.06em] text-muted">
                {t('consumeReview.before')}
              </span>
              <span className="block text-sm font-medium tabular-nums text-ink">{beforeLabel}</span>
            </div>
            <ArrowRight size={15} className="shrink-0 text-muted" aria-hidden="true" />
            <div>
              <span className="block text-[10px] font-medium uppercase tracking-[0.06em] text-muted">
                {t('consumeReview.after')}
              </span>
              <span
                className={[
                  'block text-sm font-semibold tabular-nums',
                  row.ready
                    ? willRemove
                      ? 'text-forest-soft-ink'
                      : 'text-navy'
                    : 'text-muted',
                ].join(' ')}
              >
                {row.ready && !willRemove
                  ? t('consumeReview.afterLeft', { amount: afterLabel })
                  : afterLabel}
              </span>
            </div>
          </div>
        </div>

        {hasError ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-[12px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs font-medium text-urgent-soft-ink"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{row.overflowError ?? row.amountError}</span>
          </p>
        ) : !row.included ? (
          <div className="flex items-start gap-2 rounded-[12px] border border-neutral-border bg-neutral-soft px-3.5 py-2.5 text-xs text-neutral-soft-ink">
            <Info size={15} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">{t('consumeReview.outsideFridgeNote')}</p>
              <p className="mt-0.5 opacity-80">
                {t('consumeReview.outsideFridgeTick')}
              </p>
            </div>
          </div>
        ) : !entry.needsPackageSize && !row.ready && row.question ? (
          <div className="flex items-start gap-2 rounded-[12px] border border-soon-border bg-soon-soft px-3.5 py-2.5 text-xs text-soon-soft-ink">
            <HelpCircle size={15} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">{row.question}</p>
              <p className="mt-0.5 opacity-80">
                {t('consumeReview.enterAmountOrRemove')}
              </p>
            </div>
          </div>
        ) : willRemove ? (
          <p className="rounded-[12px] border border-primary-border bg-primary-soft px-3.5 py-2.5 text-xs font-medium text-primary-soft-ink">
            {t('consumeReview.usingAllWarning', { name: item.name })}
          </p>
        ) : null}
      </div>
    </Card>
  )
}
