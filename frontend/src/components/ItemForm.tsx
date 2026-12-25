import { useRef, useState, type FormEvent } from 'react'
import { CATEGORIES, type FridgeItemPayload } from '../api/types'
import { normalizeCategory } from '../utils/categories'
import FoodIcon from './FoodIcon'
import IconPicker from './IconPicker'
import { Button, inputClassName, selectClassName } from './ui'
import { useSoundEffects } from '../context/useSoundEffects'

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
  expiration_is_estimated: false,
  icon_key: null,
}

export default function ItemForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<FridgeItemPayload>(() =>
    initial
      ? {
          ...initial,
          category: normalizeCategory(initial.category),
          expiration_date: initial.expiration_date ?? '',
          expiration_is_estimated: Boolean(initial.expiration_is_estimated),
          icon_key: initial.icon_key ?? null,
        }
      : EMPTY
  )
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const { playSound } = useSoundEffects()

  const set = <K extends keyof FridgeItemPayload>(key: K, value: FridgeItemPayload[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (validationError) setValidationError(null)
  }

  const handleDateChange = (nextDate: string) => {
    setForm((f) => ({
      ...f,
      expiration_date: nextDate,
      // Any manual edit by the user clears the "estimated" flag.
      expiration_is_estimated: false,
    }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (busyRef.current) return
    const cleanName = form.item_name.trim()
    const cleanUnit = form.unit.trim()

    if (!cleanName || cleanName.toLowerCase() === 'string') {
      setValidationError('Please enter a valid food item name.')
      playSound('error')
      return
    }
    if (!cleanUnit || cleanUnit.toLowerCase() === 'string') {
      setValidationError('Please enter a valid unit (e.g. items, lbs, oz).')
      playSound('error')
      return
    }

    busyRef.current = true
    setBusy(true)
    setValidationError(null)
    try {
      const nextDate = form.expiration_date?.trim() || null
      await onSubmit({
        ...form,
        item_name: cleanName,
        category: normalizeCategory(form.category),
        unit: cleanUnit,
        expiration_date: nextDate,
        expiration_is_estimated: Boolean(nextDate && form.expiration_is_estimated),
        icon_key: form.icon_key ?? null,
      })
      playSound(initial ? 'editSave' : 'add')
      if (!initial) setForm(EMPTY)
    } catch {
      // error surfaced by caller
      playSound('error')
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {validationError && (
        <p className="rounded-[12px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs font-medium text-urgent-soft-ink">
          {validationError}
        </p>
      )}

      {/* Live icon preview paired directly with Item Name */}
      <div className="flex items-end gap-3">
        <FoodIcon
          itemName={form.item_name}
          category={form.category}
          iconKey={form.icon_key}
          size="lg"
        />
        <label className="min-w-0 flex-1 block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Item Name</span>
          <input
            className={inputClassName}
            required
            value={form.item_name}
            onChange={(e) => set('item_name', e.target.value)}
            placeholder="e.g. Greek Yogurt, Cheddar Cheese"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Category</span>
          <select
            className={selectClassName}
            value={form.category}
            onChange={(e) => set('category', e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">Expires On</span>
            {form.expiration_date && form.expiration_is_estimated && (
              <span className="rounded-full border border-primary-border bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary-soft-ink">
                estimated
              </span>
            )}
          </div>
          <input
            className={inputClassName}
            type="date"
            value={form.expiration_date ?? ''}
            onChange={(e) => handleDateChange(e.target.value)}
          />
          {form.expiration_date && form.expiration_is_estimated && (
            <p className="mt-1 text-[11px] text-muted">
              AI-estimated date — edit it to confirm your own.
            </p>
          )}
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Quantity</span>
          <input
            className={inputClassName}
            type="number"
            min={0}
            step="any"
            required
            value={form.quantity}
            onChange={(e) => set('quantity', Number(e.target.value))}
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Unit</span>
          <input
            className={inputClassName}
            required
            value={form.unit}
            onChange={(e) => set('unit', e.target.value)}
            placeholder="items, lbs, oz, carton"
          />
        </label>
      </div>

      <IconPicker
        itemName={form.item_name}
        category={form.category}
        value={form.icon_key}
        onChange={(nextKey) => set('icon_key', nextKey)}
      />

      <div className="flex items-center justify-end gap-2.5 border-t border-line pt-4">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={busy} data-sound="none">
          {busy ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  )
}
