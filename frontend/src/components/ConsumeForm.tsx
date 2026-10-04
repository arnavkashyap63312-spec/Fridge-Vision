import { useState, type FormEvent } from 'react'
import type { FridgeItem } from '../api/types'

interface Props {
  item: FridgeItem
  onSubmit: (amount: number) => Promise<void>
  onCancel: () => void
}

export default function ConsumeForm({ item, onSubmit, onCancel }: Props) {
  const [amountInput, setAmountInput] = useState<string>(
    item.quantity > 1 ? '1' : String(item.quantity)
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const numericAmount = parseFloat(amountInput)
  const isNumber = !isNaN(numericAmount)
  const isPositive = isNumber && numericAmount > 0
  const isWithinStock = isNumber && numericAmount <= item.quantity
  const isValid = isPositive && isWithinStock
  const isConsumingAll = isNumber && numericAmount >= item.quantity
  const remaining = isValid ? Math.max(0, parseFloat((item.quantity - numericAmount).toFixed(4))) : null

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!isValid) return
    setBusy(true)
    setError(null)
    try {
      await onSubmit(numericAmount)
    } catch (err) {
      setError((err as Error).message || 'Failed to consume item')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <h2 className="mb-1 text-lg font-semibold text-gray-900 dark:text-gray-100">
        Consume {item.item_name}
      </h2>
      <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
        Select the quantity you want to consume and remove from inventory.
      </p>

      <div className="mb-4 flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-800/80">
        <span className="text-gray-600 dark:text-gray-400">Available in fridge:</span>
        <span className="font-semibold text-gray-900 dark:text-gray-100">
          {item.quantity} {item.unit}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Amount to consume
          </label>
          <div className="flex rounded-md shadow-xs">
            <input
              type="number"
              step="any"
              min="0.0001"
              max={item.quantity}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              required
              className="block w-full rounded-l-md border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
            <span className="inline-flex items-center rounded-r-md border border-l-0 border-gray-300 bg-gray-50 px-3 text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
              {item.unit}
            </span>
          </div>

          {/* Quick preset chips */}
          <div className="mt-2 flex flex-wrap gap-2">
            {item.quantity > 1 && (
              <button
                type="button"
                onClick={() => setAmountInput('1')}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  amountInput === '1'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/70 dark:text-emerald-300'
                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                }`}
              >
                1 {item.unit}
              </button>
            )}
            {item.quantity > 2 && (
              <button
                type="button"
                onClick={() => {
                  const half = Math.round((item.quantity / 2) * 100) / 100
                  setAmountInput(String(half))
                }}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  numericAmount === Math.round((item.quantity / 2) * 100) / 100
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/70 dark:text-emerald-300'
                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                }`}
              >
                Half ({Math.round((item.quantity / 2) * 100) / 100} {item.unit})
              </button>
            )}
            <button
              type="button"
              onClick={() => setAmountInput(String(item.quantity))}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                numericAmount === item.quantity
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/70 dark:text-emerald-300'
                  : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
              }`}
            >
              All ({item.quantity} {item.unit})
            </button>
          </div>
        </div>

        {/* Feedback & Preview */}
        {!isNumber || !isPositive ? (
          <div className="rounded-md bg-red-50 p-2.5 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300 border border-transparent dark:border-red-800">
            Please enter an amount greater than 0.
          </div>
        ) : !isWithinStock ? (
          <div className="rounded-md bg-red-50 p-2.5 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300 border border-transparent dark:border-red-800">
            Cannot consume more than available stock ({item.quantity} {item.unit}).
          </div>
        ) : isConsumingAll ? (
          <div className="rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            ⚠️ Consuming all {item.quantity} {item.unit}. This item will be removed from your inventory.
          </div>
        ) : (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            Remaining in inventory: <strong className="font-semibold">{remaining} {item.unit}</strong>
          </div>
        )}

        {error && <p className="rounded-md bg-red-50 p-2.5 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-md px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || !isValid}
            className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {busy
              ? 'Consuming…'
              : isConsumingAll
              ? `Consume All (${item.quantity} ${item.unit})`
              : `Consume ${numericAmount} ${item.unit}`}
          </button>
        </div>
      </form>
    </div>
  )
}
