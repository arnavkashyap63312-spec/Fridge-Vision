import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  CATEGORIES,
  STORAGE_LOCATIONS,
  type FridgeItemPayload,
  type StorageLocation,
} from '../api/types'
import { todayIsoDate } from '../utils/expiration'
import { getCategoryLabel, normalizeCategory } from '../utils/categories'
import { getStorageLocationLabel } from '../utils/storage'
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
    // Default to Other; Dairy is not a safe default for risk classification.
    category: 'Other',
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
  const { t } = useTranslation()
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
      setValidationError(t('itemForm.validationName'))
      playSound('error')
      return
    }
    if (!cleanUnit || cleanUnit.toLowerCase() === 'string') {
      setValidationError(t('itemForm.validationUnit'))
      playSound('error')
      return
    }
    if (
      form.quantity === null ||
      form.quantity === undefined ||
      !Number.isFinite(form.quantity) ||
      form.quantity <= 0
    ) {
      setValidationError(t('itemForm.validationQuantity'))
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
          <span className="mb-1.5 block text-xs font-medium text-muted">{t('itemForm.itemName')}</span>
          <input
            className={inputClassName}
            required
            value={form.item_name}
            onChange={(e) => set('item_name', e.target.value)}
            placeholder={t('itemForm.itemNamePlaceholder')}
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">{t('itemForm.category')}</span>
          <select
            className={selectClassName}
            value={form.category}
            onChange={(e) => set('category', e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {getCategoryLabel(c)}
              </option>
            ))}
          </select>
        </label>

        <div className="block">
          <label>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted">{t('itemForm.expiresOn')}</span>
              {form.expiration_date && form.expiration_is_estimated && (
                <span className="rounded-full border border-primary-border bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary-soft-ink">
                  {t('itemForm.estimated')}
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
              ? t('itemForm.expirationEstimatedHint')
              : !form.expiration_date
                ? initial?.storage_note || t('itemForm.expirationBlankHint')
                : t('itemForm.expirationUserHint')}
          </p>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">{t('itemForm.quantity')}</span>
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
          <span className="mb-1.5 block text-xs font-medium text-muted">{t('itemForm.unit')}</span>
          <input
            className={inputClassName}
            required
            value={form.unit}
            onChange={(e) => set('unit', e.target.value)}
            placeholder={t('itemForm.unitPlaceholder')}
          />
        </label>

        <div className="rounded-[12px] border border-line bg-bg/50 px-3.5 py-2.5 sm:col-span-2">
          <p className="text-xs font-medium text-ink">
            {t('itemForm.packageSize')} <span className="font-normal text-muted">{t('itemForm.optional')}</span>
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-muted">
            {t('itemForm.packageSizeHint', {
              unit: form.unit.trim() || t('itemForm.unitFallback'),
            })}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            <input
              className={inputClassName}
              type="number"
              min="0.001"
              step="any"
              placeholder={t('itemForm.packageSizeQuantityPlaceholder')}
              aria-label={t('itemForm.packageSizeQuantityLabel')}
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
              placeholder={t('itemForm.packageSizeUnitPlaceholder')}
              aria-label={t('itemForm.packageSizeUnitLabel')}
              value={form.package_size_unit ?? ''}
              onChange={(e) => set('package_size_unit', e.target.value || null)}
            />
          </div>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">{t('itemForm.storage')}</span>
          <select
            className={selectClassName}
            value={form.storage_location ?? 'fridge'}
            onChange={(e) => set('storage_location', e.target.value as StorageLocation)}
          >
            {STORAGE_LOCATIONS.map((location) => (
              <option key={location} value={location}>
                {getStorageLocationLabel(location)}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">
            {t('itemForm.boughtStoredOn')}
          </span>
          <input
            className={inputClassName}
            type="date"
            value={form.added_date ?? ''}
            onChange={(e) => set('added_date', e.target.value || null)}
          />
          <p className="mt-1 text-[11px] leading-snug text-muted">
            {t('itemForm.boughtStoredHint')}
          </p>
        </label>

        <div className="flex items-center justify-between gap-3 rounded-[12px] border border-line bg-bg/50 px-3.5 py-2.5 sm:col-span-2">
          <div>
            <p className="text-xs font-medium text-ink">{t('itemForm.alreadyOpened')}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted">
              {t('itemForm.openedHint')}
            </p>
          </div>
          <Switch
            checked={Boolean(form.is_opened)}
            onChange={() => set('is_opened', !form.is_opened)}
            label={t('itemForm.openedSwitchLabel')}
          />
        </div>

        {initial && form.added_date && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-line bg-bg/50 px-3.5 py-2.5 sm:col-span-2">
            <p className="text-[11px] leading-snug text-muted">
              {form.recalculate_estimate
                ? t('itemForm.recalculateWillHint')
                : t('itemForm.recalculatePrompt')}
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              data-sound="tap"
              disabled={busy || Boolean(form.recalculate_estimate)}
              onClick={() => set('recalculate_estimate', true)}
            >
              {form.recalculate_estimate ? t('itemForm.recalculateWillButton') : t('itemForm.recalculateButton')}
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
            {t('itemForm.cancel')}
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={busy} data-sound="none">
          {busy ? t('itemForm.saving') : submitLabel}
        </Button>
      </div>
    </form>
  )
}
