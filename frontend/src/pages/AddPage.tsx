import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  PencilLine,
  ReceiptText,
  Trash2,
} from 'lucide-react'
import { addItemsBulk } from '../api/client'
import {
  CATEGORIES,
  STORAGE_LOCATION_LABELS,
  STORAGE_LOCATIONS,
  type ExtractedFridgeItem,
  type FridgeItemPayload,
  type ScanPreviewResponse,
  type ScanType,
  type StorageLocation,
} from '../api/types'
import { useSoundEffects } from '../context/useSoundEffects'
import { useFlipLayout } from '../hooks/useFlipLayout'
import { useInventory } from '../hooks/useInventory'
import { usePageHowTo } from '../hooks/usePageHowTo'
import { normalizeCategory } from '../utils/categories'
import { todayIsoDate } from '../utils/expiration'
import { resolveFoodIconKey } from '../utils/foodIcons'
import { ADD_HOWTO_STORAGE_KEY } from '../utils/howTo'
import AddHowToTour from '../components/AddHowTo'
import FoodIcon from '../components/FoodIcon'
import HowToHelpButton from '../components/HowToHelpButton'
import IconPicker from '../components/IconPicker'
import ItemForm from '../components/ItemForm'
import ScanUpload from '../components/ScanUpload'
import {
  Button,
  Card,
  Switch,
  inputClassName,
  selectClassName,
} from '../components/ui'

export type AddMode = 'fridge_photo' | 'receipt' | 'manual'

interface Props {
  initialMode?: AddMode
  onViewInventory: () => void
}

interface ReviewItem extends ExtractedFridgeItem {
  _localId: string
  storage_location: StorageLocation
  added_date: string | null
  is_opened: boolean
}

export default function AddPage({ initialMode = 'fridge_photo', onViewInventory }: Props) {
  const { add } = useInventory()
  const { showHowTo, openHowTo, closeHowTo } = usePageHowTo(ADD_HOWTO_STORAGE_KEY)
  const { playSound } = useSoundEffects()

  const [mode, setMode] = useState<AddMode>(initialMode)
  useEffect(() => {
    setMode(initialMode)
  }, [initialMode])

  // Manual state
  const [manualSuccessItem, setManualSuccessItem] = useState<string | null>(null)

  // Scan state
  const [scanSummary, setScanSummary] = useState<string | null>(null)
  const [reviewItems, setReviewItems] = useState<ReviewItem[] | null>(null)
  const [expandedIconId, setExpandedIconId] = useState<string | null>(null)
  const [savingAll, setSavingAll] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [addedCount, setAddedCount] = useState<number | null>(null)
  const scanLayoutRef = useFlipLayout<HTMLDivElement>(
    reviewItems?.map((item) => item._localId).join(',') ?? '',
  )

  const handlePreview = (preview: ScanPreviewResponse) => {
    playSound('scanDone')
    setAddedCount(null)
    setSaveError(null)
    setScanSummary(preview.scan_summary)
    setReviewItems(
      preview.detected_items.map((item, idx) => ({
        ...item,
        category: normalizeCategory(item.category),
        expiration_date: item.expiration_date ?? '',
        expiration_is_estimated: false,
        icon_key: item.icon_key ?? resolveFoodIconKey(item.item_name, null),
        storage_location: 'fridge',
        added_date: todayIsoDate(),
        is_opened: false,
        _localId: `${Date.now()}-${idx}`,
      })),
    )
  }

  const updateItem = (localId: string, patch: Partial<ReviewItem>) => {
    setReviewItems((prev) =>
      prev
        ? prev.map((item) => (item._localId === localId ? { ...item, ...patch } : item))
        : prev,
    )
  }

  const removeItem = (localId: string) => {
    setReviewItems((prev) => (prev ? prev.filter((item) => item._localId !== localId) : prev))
    if (expandedIconId === localId) setExpandedIconId(null)
  }

  const handleAddAll = async () => {
    if (!reviewItems || reviewItems.length === 0) return
    setSavingAll(true)
    setSaveError(null)

    const payloads: FridgeItemPayload[] = []
    for (const item of reviewItems) {
      const cleanName = item.item_name.trim()
      const cleanUnit = item.unit.trim() || 'items'
      if (!cleanName || cleanName.toLowerCase() === 'string') {
        setSaveError('Please fix or remove any item with a blank name before adding.')
        playSound('error')
        setSavingAll(false)
        return
      }
      const nextDate = item.expiration_date?.trim() || null
      payloads.push({
        item_name: cleanName,
        category: normalizeCategory(item.category),
        quantity: Number.isFinite(item.quantity) && item.quantity >= 0 ? item.quantity : 1,
        unit: cleanUnit.toLowerCase() === 'string' ? 'items' : cleanUnit,
        package_size_quantity:
          item.package_size_quantity && item.package_size_quantity > 0
            ? item.package_size_quantity
            : null,
        package_size_unit: item.package_size_unit?.trim() || null,
        expiration_date: nextDate,
        expiration_is_estimated: Boolean(nextDate && item.expiration_is_estimated),
        icon_key: item.icon_key ?? null,
        storage_location: item.storage_location ?? 'fridge',
        added_date: item.added_date || null,
        is_opened: Boolean(item.is_opened),
        recalculate_estimate: false,
      })
    }

    try {
      const saved = await addItemsBulk(payloads)
      setAddedCount(saved.length)
      setReviewItems(null)
      setScanSummary(null)
      playSound('add')
    } catch (err) {
      setSaveError((err as Error).message || 'Could not save scanned items.')
      playSound('error')
    } finally {
      setSavingAll(false)
    }
  }

  const subtitle =
    mode === 'manual'
      ? 'Add groceries manually. The food icon updates automatically as you type.'
      : mode === 'receipt'
        ? "Upload a receipt photo. You'll review and edit every item before anything is saved."
        : "Upload a fridge or cart photo. You'll review and edit every item before anything is saved."

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold leading-none tracking-[-0.02em] text-navy">
            Add
          </h1>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
        </div>
        <HowToHelpButton
          onClick={openHowTo}
          label="Replay add items how-to guide"
          className="mt-0.5"
        />
      </div>

      {/* Three-option switch styled like Scan */}
      <fieldset className="grid grid-cols-3 gap-1.5 rounded-[12px] border border-line bg-bg/70 p-1">
        <legend className="sr-only">Add method</legend>
        {(
          [
            { id: 'fridge_photo', label: 'Fridge / Cart', icon: Camera },
            { id: 'receipt', label: 'Receipt', icon: ReceiptText },
            { id: 'manual', label: 'Manual', icon: PencilLine },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = mode === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id)
                setSaveError(null)
              }}
              aria-pressed={active}
              className={[
                'flex items-center justify-center gap-1.5 rounded-[9px] px-2 py-2 text-xs font-medium transition-colors cursor-pointer sm:gap-2 sm:px-3 sm:text-sm',
                active
                  ? 'bg-primary text-primary-ink shadow-[var(--shadow-card)]'
                  : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <Icon size={15} strokeWidth={1.85} className="shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          )
        })}
      </fieldset>

      {mode === 'manual' ? (
        <>
          {manualSuccessItem && (
            <div className="animate-fade-in flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-forest-border bg-forest-soft px-4 py-3 text-sm text-forest-soft-ink">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={17} />
                <span>
                  Added <strong>{manualSuccessItem}</strong> to your inventory.
                </span>
              </div>
              <Button variant="forest" size="sm" onClick={onViewInventory}>
                View inventory
              </Button>
            </div>
          )}

          <Card className="p-5 sm:p-6">
            <ItemForm
              submitLabel="Add to Inventory"
              onSubmit={async (payload) => {
                await add(payload)
                setManualSuccessItem(payload.item_name)
              }}
            />
          </Card>
        </>
      ) : (
        <>
          {addedCount !== null && (
            <div className="animate-fade-in flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-forest-border bg-forest-soft px-4 py-3 text-sm text-forest-soft-ink">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={17} />
                <span>
                  Added <strong>{addedCount}</strong> item{addedCount === 1 ? '' : 's'} to your
                  inventory.
                </span>
              </div>
              <Button variant="forest" size="sm" onClick={onViewInventory}>
                <span>View inventory</span>
                <ArrowRight size={14} />
              </Button>
            </div>
          )}

          <Card className="p-5 sm:p-6">
            <ScanUpload
              scanType={mode as ScanType}
              hideToggle
              onPreview={handlePreview}
            />
          </Card>

          {reviewItems !== null && (
            <section className="animate-fade-in space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-navy">
                    {reviewItems.length === 0
                      ? 'No items found'
                      : `Review ${reviewItems.length} item${reviewItems.length === 1 ? '' : 's'}`}
                  </h2>
                  {scanSummary && <p className="mt-0.5 text-xs text-muted">{scanSummary}</p>}
                  {reviewItems.length > 0 && (
                    <p className="mt-1 max-w-xl text-xs text-muted">
                      Missing expiration dates are estimated from USDA FoodKeeper using the
                      bought/stored date and storage spot after saving. You can edit them anytime.
                    </p>
                  )}
                </div>

                {reviewItems.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={savingAll}
                      onClick={() => {
                        setReviewItems(null)
                        setScanSummary(null)
                      }}
                    >
                      Discard
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      data-sound="none"
                      disabled={savingAll}
                      onClick={handleAddAll}
                    >
                      {savingAll ? 'Adding…' : `Add all (${reviewItems.length})`}
                    </Button>
                  </div>
                )}
              </div>

              {saveError && (
                <div className="flex items-center gap-2 rounded-[12px] border border-urgent-border bg-urgent-soft px-4 py-3 text-xs font-medium text-urgent-soft-ink">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}

              {reviewItems.length === 0 ? (
                <Card className="p-6 text-center">
                  <p className="text-sm font-medium text-ink">
                    We couldn&apos;t find any food items in this image.
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Try a clearer, well-lit photo with labels facing the camera.
                  </p>
                </Card>
              ) : (
                <div ref={scanLayoutRef} className="space-y-3">
                  {reviewItems.map((item) => {
                    const iconOpen = expandedIconId === item._localId
                    return (
                      <div key={item._localId} data-layout-key={`scan:${item._localId}`}>
                        <Card className="p-4 space-y-3">
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => setExpandedIconId(iconOpen ? null : item._localId)}
                              title="Change icon"
                              className="shrink-0 rounded-[12px] transition-opacity hover:opacity-80 cursor-pointer"
                            >
                              <FoodIcon
                                itemName={item.item_name}
                                category={item.category}
                                iconKey={item.icon_key}
                                size="md"
                              />
                            </button>

                            <div className="min-w-0 flex-1 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              <label className="sm:col-span-2 block">
                                <span className="mb-1 block text-[11px] font-medium text-muted">
                                  Name
                                </span>
                                <input
                                  className={inputClassName}
                                  value={item.item_name}
                                  onChange={(e) =>
                                    updateItem(item._localId, { item_name: e.target.value })
                                  }
                                />
                              </label>

                              <div className="grid grid-cols-2 gap-2">
                                <label className="block">
                                  <span className="mb-1 block text-[11px] font-medium text-muted">
                                    Qty
                                  </span>
                                  <input
                                    type="number"
                                    min={0}
                                    step="any"
                                    className={inputClassName}
                                    value={item.quantity}
                                    onChange={(e) =>
                                      updateItem(item._localId, {
                                        quantity: Number(e.target.value),
                                      })
                                    }
                                  />
                                </label>
                                <label className="block">
                                  <span className="mb-1 block text-[11px] font-medium text-muted">
                                    Unit
                                  </span>
                                  <input
                                    className={inputClassName}
                                    value={item.unit}
                                    onChange={(e) =>
                                      updateItem(item._localId, { unit: e.target.value })
                                    }
                                  />
                                </label>
                              </div>

                              <div className="sm:col-span-2 grid grid-cols-2 gap-2">
                                <label className="block">
                                  <span className="mb-1 block text-[11px] font-medium text-muted">
                                    Per {item.unit || 'unit'} (optional)
                                  </span>
                                  <input
                                    type="number"
                                    min="0.001"
                                    step="any"
                                    placeholder="e.g. 12"
                                    className={inputClassName}
                                    value={item.package_size_quantity ?? ''}
                                    onChange={(e) =>
                                      updateItem(item._localId, {
                                        package_size_quantity:
                                          e.target.value.trim() === ''
                                            ? null
                                            : Number(e.target.value),
                                      })
                                    }
                                  />
                                </label>
                                <label className="block">
                                  <span className="mb-1 block text-[11px] font-medium text-muted">
                                    Size unit (optional)
                                  </span>
                                  <input
                                    placeholder="e.g. eggs, gallon"
                                    className={inputClassName}
                                    value={item.package_size_unit ?? ''}
                                    onChange={(e) =>
                                      updateItem(item._localId, {
                                        package_size_unit: e.target.value || null,
                                      })
                                    }
                                  />
                                </label>
                              </div>

                              <label className="block">
                                <span className="mb-1 block text-[11px] font-medium text-muted">
                                  Category
                                </span>
                                <select
                                  className={selectClassName}
                                  value={item.category}
                                  onChange={(e) =>
                                    updateItem(item._localId, { category: e.target.value })
                                  }
                                >
                                  {CATEGORIES.map((c) => (
                                    <option key={c} value={c}>
                                      {c}
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <label className="block">
                                <div className="mb-1 flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-medium text-muted">
                                    Expires on
                                  </span>
                                  {item.expiration_date && item.expiration_is_estimated && (
                                    <span className="rounded-full border border-primary-border bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary-soft-ink">
                                      Estimated
                                    </span>
                                  )}
                                </div>
                                <input
                                  type="date"
                                  className={inputClassName}
                                  value={item.expiration_date ?? ''}
                                  onChange={(e) =>
                                    updateItem(item._localId, {
                                      expiration_date: e.target.value,
                                      expiration_is_estimated: false,
                                    })
                                  }
                                />
                                <p className="mt-1 text-[10px] leading-snug text-muted">
                                  {item.expiration_date
                                    ? 'Clear this to estimate from USDA FoodKeeper after saving.'
                                    : 'Leave blank to estimate from USDA FoodKeeper after saving.'}
                                </p>
                              </label>

                              <label className="block">
                                <span className="mb-1 block text-[11px] font-medium text-muted">
                                  Storage
                                </span>
                                <select
                                  className={selectClassName}
                                  value={item.storage_location}
                                  onChange={(e) =>
                                    updateItem(item._localId, {
                                      storage_location: e.target.value as StorageLocation,
                                    })
                                  }
                                >
                                  {STORAGE_LOCATIONS.map((location) => (
                                    <option key={location} value={location}>
                                      {STORAGE_LOCATION_LABELS[location]}
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <label className="block">
                                <span className="mb-1 block text-[11px] font-medium text-muted">
                                  Bought / stored on
                                </span>
                                <input
                                  type="date"
                                  className={inputClassName}
                                  value={item.added_date ?? ''}
                                  onChange={(e) =>
                                    updateItem(item._localId, {
                                      added_date: e.target.value || null,
                                    })
                                  }
                                />
                              </label>

                              <div className="flex items-center justify-between gap-3 rounded-[12px] border border-line bg-bg/50 px-3.5 py-2.5 sm:col-span-2">
                                <div>
                                  <p className="text-[11px] font-medium text-ink">
                                    Already opened?
                                  </p>
                                  <p className="mt-0.5 text-[10px] leading-snug text-muted">
                                    Opened food uses FoodKeeper&apos;s after-opening storage time.
                                  </p>
                                </div>
                                <Switch
                                  checked={item.is_opened}
                                  onChange={() =>
                                    updateItem(item._localId, { is_opened: !item.is_opened })
                                  }
                                  label={`Mark ${item.item_name} as opened`}
                                />
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(item._localId)}
                              aria-label={`Remove ${item.item_name}`}
                              className="mt-5 shrink-0 rounded-[10px] p-2 text-muted hover:bg-urgent-soft hover:text-urgent-soft-ink cursor-pointer"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          {iconOpen && (
                            <div className="border-t border-line pt-3">
                              <IconPicker
                                itemName={item.item_name}
                                category={item.category}
                                value={item.icon_key}
                                onChange={(nextKey) =>
                                  updateItem(item._localId, { icon_key: nextKey })
                                }
                              />
                            </div>
                          )}
                        </Card>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          )}
        </>
      )}

      {showHowTo && <AddHowToTour onClose={closeHowTo} />}
    </div>
  )
}
