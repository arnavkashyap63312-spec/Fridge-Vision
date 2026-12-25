import type { ReactNode } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  HelpCircle,
  SearchX,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { formatQuantity, formatQuantityUnit, formatUnit } from '../utils/format'
import FoodIcon from './FoodIcon'
import { Card, inputClassName, selectClassName } from './ui'

export interface ConsumeEntryItem {
  id: string
  name: string
  category: string
  iconKey: string | null
  unit: string
  quantity: number
  expirationDate: string | null
}

export interface ConsumeReviewEntry {
  localId: string
  spokenText: string
  itemId: string | null
  fallbackItem: ConsumeEntryItem | null
  amountInput: string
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
  amountError: string | null
  overflowError: string | null
  ready: boolean
  remaining: number | null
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
  onRemove: (localId: string) => void
}

function optionLabel(item: ConsumeEntryItem): string {
  const quantity = formatQuantityUnit(item.quantity, item.unit)
  return item.expirationDate
    ? `${item.name} — ${quantity} · expires ${item.expirationDate}`
    : `${item.name} — ${quantity}`
}

function lowerFirst(text: string): string {
  return text ? text.charAt(0).toLowerCase() + text.slice(1) : text
}

function QuickAmountButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={[
        'inline-flex min-h-8 cursor-pointer items-center rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
        active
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
  onRemove,
}: Props) {
  const { entry, item } = row
  const selectId = `consume-item-${entry.localId}`
  const amountId = `consume-amount-${entry.localId}`
  const chevron = (
    <ChevronDown
      size={15}
      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
      aria-hidden="true"
    />
  )

  // Not matched to anything still in the inventory: the user can pick an item or remove the row.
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
              <p className="text-sm font-semibold text-navy">Not found</p>
              <span className="inline-flex items-center whitespace-nowrap rounded-full border border-neutral-border bg-neutral-soft px-2 py-0.5 text-[10.5px] font-medium text-neutral-soft-ink">
                Not in your fridge
              </span>
            </div>
            <p className="mt-0.5 break-words text-xs text-muted">You said: “{entry.spokenText}”</p>
          </div>
          <button
            type="button"
            onClick={() => onRemove(entry.localId)}
            aria-label={`Remove “${entry.spokenText}” from this meal`}
            title="Remove from this meal"
            data-sound="delete"
            className={REMOVE_BUTTON_CLASS}
          >
            <Trash2 size={16} />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-muted">
          Nothing in your fridge matched this, so it won’t be changed. If one of your items is a
          match, pick it below to record it too.
        </p>

        <label htmlFor={selectId} className="mt-3 block">
          <span className="mb-1 block text-[11px] font-medium text-muted">
            Pick an item instead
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
              <option value="">Not in your fridge — choose an item (optional)</option>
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

  const beforeLabel = formatQuantityUnit(item.quantity, item.unit)
  const half = Math.round((item.quantity / 2) * 100) / 100
  const willRemove = row.ready && row.remaining !== null && row.remaining <= 0
  const afterLabel =
    row.ready && row.remaining !== null ? formatQuantityUnit(row.remaining, item.unit) : '—'
  const hasError = Boolean(row.amountError || row.overflowError)
  const suggestedIsSelected = row.suggested !== null && row.suggested.id === item.id

  return (
    <Card className="animate-fade-in p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <FoodIcon itemName={item.name} category={item.category} iconKey={item.iconKey} size="md" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="break-words text-sm font-semibold text-navy">{item.name}</p>
            {hasError ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-urgent-border bg-urgent-soft px-2 py-0.5 text-[10.5px] font-medium text-urgent-soft-ink">
                <AlertCircle size={11} />
                Check amount
              </span>
            ) : row.ready && willRemove ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-primary-border bg-primary-soft px-2 py-0.5 text-[10.5px] font-medium text-primary-soft-ink">
                <Check size={11} />
                Uses it all
              </span>
            ) : row.ready ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-forest-border bg-forest-soft px-2 py-0.5 text-[10.5px] font-medium text-forest-soft-ink">
                <Check size={11} />
                Ready
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-soon-border bg-soon-soft px-2 py-0.5 text-[10.5px] font-medium text-soon-soft-ink">
                <HelpCircle size={11} />
                Needs amount
              </span>
            )}
          </div>
          <p className="mt-0.5 break-words text-xs text-muted">You said: “{entry.spokenText}”</p>
        </div>

        <button
          type="button"
          onClick={() => onRemove(entry.localId)}
          aria-label={`Remove ${item.name} from this meal`}
          title="Remove from this meal"
          data-sound="delete"
          className={REMOVE_BUTTON_CLASS}
        >
          <Trash2 size={16} />
        </button>
      </div>

      <div className="mt-3 space-y-3">
        <label htmlFor={selectId} className="block">
          <span className="mb-1 block text-[11px] font-medium text-muted">Matched item</span>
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
                    <strong className="font-semibold text-ink">{row.suggested.name}</strong> is
                    suggested{row.suggestionReason ? ` — ${lowerFirst(row.suggestionReason)}` : ''}.
                  </span>
                ) : (
                  <>
                    <span>
                      Suggested:{' '}
                      <strong className="font-semibold text-ink">{row.suggested.name}</strong>
                      {row.suggestionReason ? ` — ${lowerFirst(row.suggestionReason)}` : ''}.
                    </span>
                    <button
                      type="button"
                      onClick={() => onPick(entry.localId, row.suggested!.id)}
                      className="cursor-pointer rounded-full border border-primary-border bg-primary-soft px-2 py-0.5 text-[10.5px] font-semibold text-primary-soft-ink transition-colors hover:brightness-95"
                    >
                      Use suggestion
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
                  {row.suggested && !suggestedIsSelected ? 'Other matches' : 'Switch to'}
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
                      <span className="text-[10px] text-muted">· {alternative.expirationDate}</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div>
            <label
              htmlFor={amountId}
              className="mb-1 block text-[11px] font-medium text-muted"
            >
              Amount eaten
            </label>
            <div className="flex items-center gap-2">
              <input
                id={amountId}
                type="number"
                inputMode="decimal"
                min="0"
                max={item.quantity}
                step="any"
                placeholder="e.g. 1"
                value={entry.amountInput}
                onChange={(event) => onAmount(entry.localId, event.target.value)}
                aria-invalid={hasError}
                className={`${inputClassName} min-w-0 flex-1`}
              />
              <span className="inline-flex min-h-[42px] shrink-0 items-center rounded-[12px] border border-line bg-surface-subtle px-3 text-sm font-medium text-muted">
                {item.unit}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {item.quantity > 1 && (
                <QuickAmountButton
                  active={row.amount !== null && Math.abs(row.amount - 1) < 1e-6}
                  onClick={() => onAmount(entry.localId, '1')}
                >
                  1 {formatUnit(1, item.unit)}
                </QuickAmountButton>
              )}
              {item.quantity > 2 && (
                <QuickAmountButton
                  active={row.amount !== null && Math.abs(row.amount - half) < 1e-6}
                  onClick={() => onAmount(entry.localId, formatQuantity(half))}
                >
                  Half ({formatQuantityUnit(half, item.unit)})
                </QuickAmountButton>
              )}
              <QuickAmountButton
                active={
                  row.amount !== null && Math.abs(row.amount - item.quantity) < 1e-6
                }
                onClick={() => onAmount(entry.localId, formatQuantity(item.quantity))}
              >
                All ({beforeLabel})
              </QuickAmountButton>
            </div>
          </div>

          <div
            className="flex items-center justify-between gap-3 rounded-[12px] border border-line bg-bg/70 px-3.5 py-2.5 sm:justify-start"
            aria-live="polite"
          >
            <div>
              <span className="block text-[10px] font-medium uppercase tracking-[0.06em] text-muted">
                Before
              </span>
              <span className="block text-sm font-medium tabular-nums text-ink">{beforeLabel}</span>
            </div>
            <ArrowRight size={15} className="shrink-0 text-muted" aria-hidden="true" />
            <div>
              <span className="block text-[10px] font-medium uppercase tracking-[0.06em] text-muted">
                After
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
                {afterLabel}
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
        ) : !row.ready && row.question ? (
          <div className="flex items-start gap-2 rounded-[12px] border border-soon-border bg-soon-soft px-3.5 py-2.5 text-xs text-soon-soft-ink">
            <HelpCircle size={15} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">{row.question}</p>
              <p className="mt-0.5 opacity-80">Enter the amount above, or remove this item.</p>
            </div>
          </div>
        ) : willRemove ? (
          <p className="rounded-[12px] border border-primary-border bg-primary-soft px-3.5 py-2.5 text-xs font-medium text-primary-soft-ink">
            Using all of it will mark {item.name} as consumed and remove it from your inventory.
          </p>
        ) : null}
      </div>
    </Card>
  )
}
