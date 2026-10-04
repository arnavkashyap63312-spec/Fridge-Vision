import { useState, type FormEvent } from 'react'
import { CATEGORIES, type FridgeItemPayload } from '../api/types'

interface Props {
  initial?: FridgeItemPayload
  submitLabel: string
  onSubmit: (payload: FridgeItemPayload) => Promise<void>
  onCancel?: () => void
}

const EMPTY: FridgeItemPayload = {
  item_name: '',
  category: CATEGORIES[0],
  quantity: 1,
  unit: 'items',
  expiration_date: '',
}

const input =
  'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100'

export default function ItemForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<FridgeItemPayload>(initial ?? EMPTY)
  const [busy, setBusy] = useState(false)

  const set = (key: keyof FridgeItemPayload, value: string | number) =>
    setForm((f) => ({ ...f, [key]: value }))

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await onSubmit({ ...form, expiration_date: form.expiration_date || null })
      if (!initial) setForm(EMPTY)
    } catch {
      // error is surfaced by the caller's banner
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
      <label className="col-span-2 text-sm">
        <span className="mb-1 block font-medium text-gray-700 dark:text-gray-300">Item name</span>
        <input
          className={input}
          required
          value={form.item_name}
          onChange={(e) => set('item_name', e.target.value)}
          placeholder="Whole Milk"
        />
      </label>
      <label className="text-sm">
        <span className="mb-1 block font-medium text-gray-700 dark:text-gray-300">Category</span>
        <select className={input} value={form.category} onChange={(e) => set('category', e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c} className="dark:bg-gray-800 dark:text-gray-100">{c}</option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        <span className="mb-1 block font-medium text-gray-700 dark:text-gray-300">Expires</span>
        <input
          className={input}
          type="date"
          value={form.expiration_date ?? ''}
          onChange={(e) => set('expiration_date', e.target.value)}
        />
      </label>
      <label className="text-sm">
        <span className="mb-1 block font-medium text-gray-700 dark:text-gray-300">Quantity</span>
        <input
          className={input}
          type="number"
          min={0}
          step="any"
          required
          value={form.quantity}
          onChange={(e) => set('quantity', Number(e.target.value))}
        />
      </label>
      <label className="text-sm">
        <span className="mb-1 block font-medium text-gray-700 dark:text-gray-300">Unit</span>
        <input
          className={input}
          required
          value={form.unit}
          onChange={(e) => set('unit', e.target.value)}
          placeholder="items, lbs, oz"
        />
      </label>
      <div className="col-span-2 flex justify-end gap-2 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {busy ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
