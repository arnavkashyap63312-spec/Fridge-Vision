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
      <h2 className="mb-1 text-lg font-black text-gray-900 dark:text-gray-100 flex items-center gap-2">
        <span>🍽️ Consume {item.item_name}</span>
      </h2>
      <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">
        Choose how much you used to keep your inventory perfectly in sync.
      </p>

      <div className="mb-4 flex items-center justify-between rounded-2xl border border-gray-200/90 bg-gray-50/80 px-3.5 py-2.5 text-xs dark:border-white/8 dark:bg-white/4">
        <span className="font-semibold text-gray-600 dark:text-gray-400">Available in fridge:</span>
        <span className="font-black text-emerald-800 dark:text-emerald-300 text-sm">
          {item.quantity} {item.unit}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-gray-700 dark:text-gray-300">
            Amount to consume
          </label>
          <div className="flex rounded-2xl shadow-xs overflow-hidden border border-gray-200 dark:border-white/10">
            <input
              type="number"
              step="any"
              min="0.0001"
              max={item.quantity}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              required
              className="block w-full px-3.5 py-2.5 text-sm font-semibold bg-white dark:bg-white/5 focus:outline-none dark:text-white"
            />
            <span className="inline-flex items-center border-l border-gray-200 bg-gray-100/80 px-4 text-xs font-bold text-gray-600 dark:border-white/10 dark:bg-white/10 dark:text-gray-300">
              {item.unit}
            </span>
          </div>

          {/* Quick preset chips (Duolingo style tactile buttons) */}
          <div className="mt-2.5 flex flex-wrap gap-2">
            {item.quantity > 1 && (
              <button
                type="button"
                onClick={() => setAmountInput('1')}
                className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all duration-150 cursor-pointer ${
                  amountInput === '1'
                    ? 'duo-btn-emerald'
                    : 'duo-btn-neutral text-gray-600 dark:text-gray-300'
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
                className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all duration-150 cursor-pointer ${
                  numericAmount === Math.round((item.quantity / 2) * 100) / 100
                    ? 'duo-btn-emerald'
                    : 'duo-btn-neutral text-gray-600 dark:text-gray-300'
                }`}
              >
                Half ({Math.round((item.quantity / 2) * 100) / 100} {item.unit})
              </button>
            )}
            <button
              type="button"
              onClick={() => setAmountInput(String(item.quantity))}
              className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all duration-150 cursor-pointer ${
                numericAmount === item.quantity
                  ? 'duo-btn-amber'
                  : 'duo-btn-neutral text-gray-600 dark:text-gray-300'
              }`}
            >
              All ({item.quantity} {item.unit})
            </button>
          </div>
        </div>

        {/* Feedback & Preview */}
        {!isNumber || !isPositive ? (
          <div className="rounded-2xl bg-red-50 p-3 text-xs font-bold text-red-700 dark:bg-red-950/60 dark:text-red-300 border border-red-200">
            Please enter an amount greater than 0.
          </div>
        ) : !isWithinStock ? (
          <div className="rounded-2xl bg-red-50 p-3 text-xs font-bold text-red-700 dark:bg-red-950/60 dark:text-red-300 border border-red-200">
            Cannot consume more than available stock ({item.quantity} {item.unit}).
          </div>
        ) : isConsumingAll ? (
          <div className="animate-jelly-pop rounded-2xl border-2 border-amber-300 bg-amber-50 p-3 text-xs font-bold text-amber-900 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200">
            ⚠️ Consuming all {item.quantity} {item.unit}. This will clear the item from your fridge!
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/80 p-3 text-xs font-bold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200">
            Remaining in inventory: <strong className="font-black text-emerald-700 dark:text-emerald-300">{remaining} {item.unit}</strong>
          </div>
        )}

        {error && <p className="rounded-2xl bg-red-100 p-3 text-xs font-bold text-red-700">{error}</p>}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="duo-btn-neutral px-4 py-2 text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || !isValid}
            className={`px-5 py-2 text-xs cursor-pointer ${
              isConsumingAll ? 'duo-btn-amber' : 'duo-btn-emerald'
            }`}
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
