import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { FridgeItem } from '../api/types'
import { formatQuantityUnit } from '../utils/format'
import { Button, inputClassName } from './ui'
import FoodIcon from './FoodIcon'
import { useSoundEffects } from '../context/useSoundEffects'

interface Props {
  item: FridgeItem
  onSubmit: (amount: number) => Promise<void>
  onCancel: () => void
}

export default function ConsumeForm({ item, onSubmit, onCancel }: Props) {
  const { t } = useTranslation()
  const [amountInput, setAmountInput] = useState<string>(
    item.quantity > 1 ? '1' : String(item.quantity)
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { playSound } = useSoundEffects()

  const numericAmount = parseFloat(amountInput)
  const isNumber = !isNaN(numericAmount)
  const isPositive = isNumber && numericAmount > 0
  const isWithinStock = isNumber && numericAmount <= item.quantity
  const isValid = item.quantity === 0 ? true : isPositive && isWithinStock
  const isConsumingAll = item.quantity === 0 || (isNumber && numericAmount >= item.quantity)
  const remaining =
    isValid && !isConsumingAll
      ? Math.max(0, parseFloat((item.quantity - numericAmount).toFixed(4)))
      : 0

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!isValid) {
      playSound('error')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onSubmit(item.quantity === 0 ? 0 : numericAmount)
      playSound(isConsumingAll ? 'delete' : 'editSave')
    } catch (err) {
      setError((err as Error).message || t('consumeForm.errorFallback'))
      playSound('error')
    } finally {
      setBusy(false)
    }
  }

  const half = Math.round((item.quantity / 2) * 100) / 100

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <FoodIcon
          itemName={item.item_name}
          category={item.category}
          iconKey={item.icon_key}
          size="md"
        />
        <div className="min-w-0">
          <h2 className="truncate font-display text-xl font-semibold leading-tight text-navy">
            {t('consumeForm.title', { name: item.item_name })}
          </h2>
          <p className="text-xs text-muted">
            {t('consumeForm.available')}{' '}
            <span className="font-medium text-ink">{formatQuantityUnit(item.quantity, item.unit)}</span>
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {item.quantity > 0 && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">
              {t('consumeForm.amountLabel')}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="any"
                min="0.0001"
                max={item.quantity}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                required
                className={inputClassName}
              />
              <span className="shrink-0 rounded-[12px] border border-line bg-surface-subtle px-3.5 py-2.5 text-sm font-medium text-muted">
                {item.unit}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {item.quantity > 1 && (
                <Button
                  size="sm"
                  variant={amountInput === '1' ? 'primary' : 'secondary'}
                  onClick={() => setAmountInput('1')}
                >
                  {formatQuantityUnit(1, item.unit)}
                </Button>
              )}
              {item.quantity > 2 && (
                <Button
                  size="sm"
                  variant={numericAmount === half ? 'primary' : 'secondary'}
                  onClick={() => setAmountInput(String(half))}
                >
                  {t('consumeForm.halfButton', { quantity: formatQuantityUnit(half, item.unit) })}
                </Button>
              )}
              <Button
                size="sm"
                variant={numericAmount === item.quantity ? 'primary' : 'secondary'}
                onClick={() => setAmountInput(String(item.quantity))}
              >
                {t('consumeForm.allButton', {
                  quantity: formatQuantityUnit(item.quantity, item.unit),
                })}
              </Button>
            </div>
          </div>
        )}

        {item.quantity > 0 && (!isNumber || !isPositive) ? (
          <p className="rounded-[12px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs font-medium text-urgent-soft-ink">
            {t('consumeForm.positiveError')}
          </p>
        ) : item.quantity > 0 && !isWithinStock ? (
          <p className="rounded-[12px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs font-medium text-urgent-soft-ink">
            {t('consumeForm.overStockError', {
              quantity: formatQuantityUnit(item.quantity, item.unit),
            })}
          </p>
        ) : isConsumingAll ? (
          <p className="rounded-[12px] border border-primary-border bg-primary-soft px-3.5 py-2.5 text-xs font-medium text-primary-soft-ink">
            {t('consumeForm.consumingAllNotice', { name: item.item_name })}
          </p>
        ) : (
          <p className="rounded-[12px] border border-forest-border bg-forest-soft px-3.5 py-2.5 text-xs font-medium text-forest-soft-ink">
            {t('consumeForm.remainingAfter')}{' '}
            <strong>{formatQuantityUnit(remaining, item.unit)}</strong>
          </p>
        )}

        {error && (
          <p className="rounded-[12px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs font-medium text-urgent-soft-ink">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2.5 border-t border-line pt-4">
          <Button variant="secondary" disabled={busy} onClick={onCancel}>
            {t('consumeForm.cancel')}
          </Button>
          <Button type="submit" variant="primary" disabled={busy || !isValid} data-sound="none">
            {busy
              ? t('consumeForm.consuming')
              : isConsumingAll
              ? t('consumeForm.consumeAll')
              : t('consumeForm.consumeAmount', {
                  amount: formatQuantityUnit(numericAmount, item.unit),
                })}
          </Button>
        </div>
      </form>
    </div>
  )
}
