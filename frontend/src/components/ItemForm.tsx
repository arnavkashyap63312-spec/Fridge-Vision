import { useState, type FormEvent } from 'react'
import { CATEGORIES, type FridgeItemPayload } from '../api/types'

interface Props {
  initial?: FridgeItemPayload
  submitLabel: string
  onSubmit: (payload: FridgeItemPayload) => Promise<void>
  onCancel?: () => void
}

const EMPTY: FridgeItemPayload = {
  item_name:       '',
  category:        CATEGORIES[0],
  quantity:        1,
  unit:            'items',
  expiration_date: '',
}

const inputCls =
  'w-full rounded-2xl border border-gray-200 px-3.5 py-2.5 text-sm font-semibold transition-all focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/10 dark:bg-white/5 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-emerald-500 dark:focus:bg-white/8'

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
      // error surfaced by caller
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3.5">
      <label className="col-span-2 text-xs font-bold text-gray-700 dark:text-gray-300">
        <span className="mb-1.5 block">Item Name</span>
        <input
          className={inputCls}
          required
          value={form.item_name}
          onChange={(e) => set('item_name', e.target.value)}
          placeholder="e.g. Greek Yogurt, Cheddar Cheese"
        />
      </label>

      <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
        <span className="mb-1.5 block">Category</span>
        <select className={inputCls} value={form.category} onChange={(e) => set('category', e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c} className="dark:bg-gray-900 dark:text-gray-100">{c}</option>
          ))}
        </select>
      </label>

      <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
        <span className="mb-1.5 block">Expires On</span>
        <input
          className={inputCls}
          type="date"
          value={form.expiration_date ?? ''}
          onChange={(e) => set('expiration_date', e.target.value)}
        />
      </label>

      <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
        <span className="mb-1.5 block">Quantity</span>
        <input
          className={inputCls}
          type="number"
          min={0}
          step="any"
          required
          value={form.quantity}
          onChange={(e) => set('quantity', Number(e.target.value))}
        />
      </label>

      <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
        <span className="mb-1.5 block">Unit</span>
        <input
          className={inputCls}
          required
          value={form.unit}
          onChange={(e) => set('unit', e.target.value)}
          placeholder="items, lbs, oz, pack"
        />
      </label>

      <div className="col-span-2 flex justify-end gap-2.5 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="duo-btn-neutral px-4 py-2 text-xs cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={busy}
          className="duo-btn-emerald px-5 py-2 text-xs cursor-pointer disabled:opacity-50"
        >
          {busy ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
