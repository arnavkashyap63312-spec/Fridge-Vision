import { useState } from 'react'
import { AlertCircle, ArrowRight, CheckCircle2, Trash2 } from 'lucide-react'
import { addItemsBulk } from '../api/client'
import {
  CATEGORIES,
  type ExtractedFridgeItem,
  type FridgeItemPayload,
  type ScanPreviewResponse,
} from '../api/types'
import { normalizeCategory } from '../utils/categories'
import { resolveFoodIconKey } from '../utils/foodIcons'
import { SCAN_HOWTO_STORAGE_KEY } from '../utils/howTo'
import { usePageHowTo } from '../hooks/usePageHowTo'
import { useFlipLayout } from '../hooks/useFlipLayout'
import ScanUpload from '../components/ScanUpload'
import FoodIcon from '../components/FoodIcon'
import IconPicker from '../components/IconPicker'
import HowToHelpButton from '../components/HowToHelpButton'
import ScanHowToTour from '../components/ScanHowTo'
import { Button, Card, inputClassName, selectClassName } from '../components/ui'
import { useSoundEffects } from '../context/useSoundEffects'

interface Props {
  onViewInventory: () => void
}

interface ReviewItem extends ExtractedFridgeItem {
  _localId: string
}

export default function ScanPage({ onViewInventory }: Props) {
  const [scanSummary, setScanSummary] = useState<string | null>(null)
  const [reviewItems, setReviewItems] = useState<ReviewItem[] | null>(null)
  const [expandedIconId, setExpandedIconId] = useState<string | null>(null)
  const [savingAll, setSavingAll] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [addedCount, setAddedCount] = useState<number | null>(null)
  const scanLayoutRef = useFlipLayout<HTMLDivElement>(reviewItems?.map((item) => item._localId).join(',') ?? '')
  const { showHowTo, openHowTo, closeHowTo } = usePageHowTo(SCAN_HOWTO_STORAGE_KEY)
  const { playSound } = useSoundEffects()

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
        expiration_is_estimated: Boolean(item.expiration_date && item.expiration_is_estimated),
        // Preserve explicit AI icon_key, or leave null so FoodIcon auto-matches/falls back cleanly.
        icon_key: item.icon_key ?? resolveFoodIconKey(item.item_name, null),
        _localId: `${Date.now()}-${idx}`,
      }))
    )
  }

  const updateItem = (localId: string, patch: Partial<ReviewItem>) => {
    setReviewItems((prev) =>
      prev
        ? prev.map((item) => (item._localId === localId ? { ...item, ...patch } : item))
        : prev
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
        expiration_date: nextDate,
        expiration_is_estimated: Boolean(nextDate && item.expiration_is_estimated),
        icon_key: item.icon_key ?? null,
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

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold leading-none tracking-[-0.02em] text-navy">Scan</h1>
          <p className="mt-1 text-sm text-muted">
            Upload a fridge, cart, or receipt photo. You'll review and edit every item before anything is saved.
          </p>
        </div>
        <HowToHelpButton
          onClick={openHowTo}
          label="Replay scan how-to guide"
          className="mt-0.5"
        />
      </div>

      {addedCount !== null && (
        <div className="animate-fade-in flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-forest-border bg-forest-soft px-4 py-3 text-sm text-forest-soft-ink">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={17} />
            <span>
              Added <strong>{addedCount}</strong> item{addedCount === 1 ? '' : 's'} to your inventory.
            </span>
          </div>
          <Button variant="forest" size="sm" onClick={onViewInventory}>
            <span>View inventory</span>
            <ArrowRight size={14} />
          </Button>
        </div>
      )}

      <Card className="p-5 sm:p-6">
        <ScanUpload onPreview={handlePreview} />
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
                We couldn't find any food items in this image.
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
                          <span className="mb-1 block text-[11px] font-medium text-muted">Name</span>
                          <input
                            className={inputClassName}
                            value={item.item_name}
                            onChange={(e) => updateItem(item._localId, { item_name: e.target.value })}
                          />
                        </label>

                        <div className="grid grid-cols-2 gap-2">
                          <label className="block">
                            <span className="mb-1 block text-[11px] font-medium text-muted">Qty</span>
                            <input
                              type="number"
                              min={0}
                              step="any"
                              className={inputClassName}
                              value={item.quantity}
                              onChange={(e) =>
                                updateItem(item._localId, { quantity: Number(e.target.value) })
                              }
                            />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[11px] font-medium text-muted">Unit</span>
                            <input
                              className={inputClassName}
                              value={item.unit}
                              onChange={(e) => updateItem(item._localId, { unit: e.target.value })}
                            />
                          </label>
                        </div>

                        <label className="block">
                          <span className="mb-1 block text-[11px] font-medium text-muted">Category</span>
                          <select
                            className={selectClassName}
                            value={item.category}
                            onChange={(e) => updateItem(item._localId, { category: e.target.value })}
                          >
                            {CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="sm:col-span-2 block">
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-muted">Expires on</span>
                            {item.expiration_date && item.expiration_is_estimated && (
                              <span className="rounded-full border border-primary-border bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary-soft-ink">
                                estimated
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
                                // Clear estimated flag as soon as the user changes the date.
                                expiration_is_estimated: false,
                              })
                            }
                          />
                        </label>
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
                          onChange={(nextKey) => updateItem(item._localId, { icon_key: nextKey })}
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

      {showHowTo && <ScanHowToTour onClose={closeHowTo} />}
    </div>
  )
}
