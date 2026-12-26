import { useRef, useState, type FormEvent } from 'react'
import {
  CATEGORIES,
  STORAGE_LOCATION_LABELS,
  STORAGE_LOCATIONS,
  type FridgeItemPayload,
  type StorageLocation,
} from '../api/types'
import { todayIsoDate } from '../utils/expiration'
import { normalizeCategory } from '../utils/categories'
import FoodIcon from './FoodIcon'
import IconPicker from './IconPicker'
import { Button, Switch, inputClassName, selectClassName } from './ui'
import { useSoundEffects } from '../context/useSoundEffects'

interface Props {
  initial?: FridgeItemPayload & { storage_note?: string | null }
  submitLabel: string
  onSubmit: (payload: FridgeItemPayload) => Promise<void>
  onCancel?: () => void
}

function emptyForm(): FridgeItemPayload {
  return {
    item_name: '',
    category: CATEGORIES[0],
    quantity: 1,
    unit: 'items',
    package_size_quantity: null,
    package_size_unit: null,
    expiration_date: '',
    expiration_is_estimated: false,
    icon_key: null,
    storage_location: 'fridge',
    added_date: todayIsoDate(),
    is_opened: false,
    recalculate_estimate: false,
  }
}

function formFromInitial(initial: FridgeItemPayload): FridgeItemPayload {
  return {
    ...emptyForm(),
    ...initial,
    category: normalizeCategory(initial.category),
    expiration_date: initial.expiration_date ?? '',
    expiration_is_estimated: Boolean(
      initial.expiration_date && initial.expiration_is_estimated
    ),
    icon_key: initial.icon_key ?? null,
    storage_location: initial.storage_location ?? 'fridge',
    // Never assume today for an old item that has no saved date.
    added_date: initial.added_date ?? '',
    package_size_quantity: initial.package_size_quantity ?? null,
    package_size_unit: initial.package_size_unit ?? null,
    is_opened: Boolean(initial.is_opened),
    recalculate_estimate: false,
  }
}

export default function ItemForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<FridgeItemPayload>(() =>
    initial ? formFromInitial(initial) : emptyForm()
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
      recalculate_estimate: false,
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
    if (
      form.quantity === null ||
      form.quantity === undefined ||
      !Number.isFinite(form.quantity) ||
      form.quantity <= 0
    ) {
      setValidationError('Please enter a quantity greater than 0 — empty items are not saved.')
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
        package_size_quantity:
          form.package_size_quantity && form.package_size_quantity > 0
            ? form.package_size_quantity
            : null,
        package_size_unit: form.package_size_unit?.trim() || null,
        expiration_date: nextDate,
        expiration_is_estimated: Boolean(nextDate && form.expiration_is_estimated),
        icon_key: form.icon_key ?? null,
        storage_location: form.storage_location ?? 'fridge',
        added_date: form.added_date?.trim() || null,
        is_opened: Boolean(form.is_opened),
        recalculate_estimate: Boolean(form.recalculate_estimate),
      })
      playSound(initial ? 'editSave' : 'add')
      if (!initial) setForm(emptyForm())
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

        <div className="block">
          <label>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted">Expires On</span>
              {form.expiration_date && form.expiration_is_estimated && (
                <span className="rounded-full border border-primary-border bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary-soft-ink">
                  Estimated
                </span>
              )}
            </div>
            <input
              className={inputClassName}
              type="date"
              value={form.expiration_date ?? ''}
              onChange={(e) => handleDateChange(e.target.value)}
            />
          </label>
          <p className="mt-1 text-[11px] leading-snug text-muted">
            {form.expiration_date && form.expiration_is_estimated
              ? 'Estimated from USDA FoodKeeper — edit the date to override it.'
              : !form.expiration_date
                ? initial?.storage_note ||
                  'Leave blank to estimate from USDA FoodKeeper using the added date and storage.'
                : 'Date entered by you.'}
          </p>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Quantity</span>
          <input
            className={inputClassName}
            type="number"
            min={0.001}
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

        <div className="rounded-[12px] border border-line bg-bg/50 px-3.5 py-2.5 sm:col-span-2">
          <p className="text-xs font-medium text-ink">
            Package size <span className="font-normal text-muted">(optional)</span>
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-muted">
            Tell us what&apos;s inside 1 {form.unit.trim() || 'unit'} (e.g. 1 carton = 12 eggs, 1 bottle = 1 gallon) for smart unit math.
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            <input
              className={inputClassName}
              type="number"
              min="0.001"
              step="any"
              placeholder="e.g. 12"
              aria-label="Package size quantity"
              value={form.package_size_quantity ?? ''}
              onChange={(e) =>
                set(
                  'package_size_quantity',
                  e.target.value.trim() === '' ? null : Number(e.target.value),
                )
              }
            />
            <input
              className={inputClassName}
              type="text"
              placeholder="e.g. eggs, gallon, slices"
              aria-label="Package size unit"
              value={form.package_size_unit ?? ''}
              onChange={(e) => set('package_size_unit', e.target.value || null)}
            />
          </div>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Storage</span>
          <select
            className={selectClassName}
            value={form.storage_location ?? 'fridge'}
            onChange={(e) => set('storage_location', e.target.value as StorageLocation)}
          >
            {STORAGE_LOCATIONS.map((location) => (
              <option key={location} value={location}>
                {STORAGE_LOCATION_LABELS[location]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">
            Bought / stored on
          </span>
          <input
            className={inputClassName}
            type="date"
            value={form.added_date ?? ''}
            onChange={(e) => set('added_date', e.target.value || null)}
          />
          <p className="mt-1 text-[11px] leading-snug text-muted">
            Used with USDA FoodKeeper to estimate a missing expiration date.
          </p>
        </label>

        <div className="flex items-center justify-between gap-3 rounded-[12px] border border-line bg-bg/50 px-3.5 py-2.5 sm:col-span-2">
          <div>
            <p className="text-xs font-medium text-ink">Already opened?</p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted">
              Opened food uses FoodKeeper's after-opening storage time.
            </p>
          </div>
          <Switch
            checked={Boolean(form.is_opened)}
            onChange={() => set('is_opened', !form.is_opened)}
            label="Item has been opened"
          />
        </div>

        {initial && form.added_date && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-line bg-bg/50 px-3.5 py-2.5 sm:col-span-2">
            <p className="text-[11px] leading-snug text-muted">
              {form.recalculate_estimate
                ? 'The expiration date will be recalculated from USDA FoodKeeper when you save.'
                : 'Want a fresh estimate from FoodKeeper for these details?'}
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              data-sound="tap"
              disabled={busy || Boolean(form.recalculate_estimate)}
              onClick={() => set('recalculate_estimate', true)}
            >
              {form.recalculate_estimate ? 'Will recalculate' : 'Recalculate estimate'}
            </Button>
          </div>
        )}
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
