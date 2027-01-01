import { useEffect, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  PencilLine,
  ReceiptText,
  Trash2,
} from 'lucide-react'
import { addItemsBulk } from '../api/client'
import {
  CATEGORIES,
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
import { getCategoryLabel, normalizeCategory } from '../utils/categories'
import { todayIsoDate } from '../utils/expiration'
import { getStorageLocationLabel } from '../utils/storage'
import { formatInventoryDisplay } from '../utils/format'
import { resolveFoodIconKey } from '../utils/foodIcons'
import { ADD_HOWTO_STORAGE_KEY } from '../utils/howTo'
import AddHowToTour from '../components/AddHowTo'
import ConfidenceRing from '../components/ConfidenceRing'
import FoodIcon from '../components/FoodIcon'
import HowToHelpButton from '../components/HowToHelpButton'
import MobileSettingsButton from '../components/MobileSettingsButton'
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
  onOpenSettings?: () => void
  onViewInventory: () => void
}

interface ReviewItem extends ExtractedFridgeItem {
  _localId: string
  storage_location: StorageLocation
  added_date: string | null
  is_opened: boolean
}

export default function AddPage({ initialMode = 'fridge_photo', onOpenSettings, onViewInventory }: Props) {
  const { t } = useTranslation()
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
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null)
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
    setExpandedRowId(null)
    setExpandedIconId(null)
    const mapped: ReviewItem[] = preview.detected_items.map((item, idx) => ({
      ...item,
      category: normalizeCategory(item.category),
      expiration_date: item.expiration_date ?? '',
      expiration_is_estimated: false,
      icon_key: item.icon_key ?? resolveFoodIconKey(item.item_name, null),
      storage_location: 'fridge',
      added_date: todayIsoDate(),
      is_opened: false,
      _localId: `${Date.now()}-${idx}`,
    }))
    // Sort ONCE on load: highest AI confidence first, unknown (null) scores last.
    mapped.sort((a, b) => {
      const aHas = typeof a.confidence === 'number' && Number.isFinite(a.confidence)
      const bHas = typeof b.confidence === 'number' && Number.isFinite(b.confidence)
      if (aHas && bHas) return (b.confidence as number) - (a.confidence as number)
      if (aHas) return -1
      if (bHas) return 1
      return 0
    })
    setReviewItems(mapped)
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
    if (expandedRowId === localId) setExpandedRowId(null)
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
        setSaveError(t('addPage.blankNameError'))
        playSound('error')
        setSavingAll(false)
        return
      }
      if (!Number.isFinite(item.quantity) || item.quantity <= 0) {
        setSaveError(
          t('addPage.quantityError', {
            name: cleanName || t('addPage.everyItem'),
          }),
        )
        playSound('error')
        setSavingAll(false)
        return
      }
      const nextDate = item.expiration_date?.trim() || null
      payloads.push({
        item_name: cleanName,
        category: normalizeCategory(item.category),
        quantity: Number.isFinite(item.quantity) && item.quantity > 0 ? item.quantity : 1,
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
      setSaveError((err as Error).message || t('addPage.saveErrorFallback'))
      playSound('error')
    } finally {
      setSavingAll(false)
    }
  }

  const subtitle =
    mode === 'manual'
      ? t('addPage.subtitleManual')
      : mode === 'receipt'
        ? t('addPage.subtitleReceipt')
        : t('addPage.subtitleFridge')

  return (
    <div className="mx-auto max-w-2xl space-y-4 sm:space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-semibold leading-none tracking-[-0.02em] text-navy sm:text-4xl">
            {t('addPage.title')}
          </h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">{subtitle}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <HowToHelpButton
            onClick={openHowTo}
            label={t('addPage.howToLabel')}
            className="max-md:h-10 max-md:w-10"
          />
          <MobileSettingsButton onClick={onOpenSettings} />
        </div>
      </div>

      {/* Three-option switch styled like Scan */}
      <fieldset className="grid grid-cols-3 gap-1.5 rounded-[12px] border border-line bg-surface-subtle/60 p-1">
        <legend className="sr-only">{t('addPage.methodLegend')}</legend>
        {(
          [
            { id: 'fridge_photo', label: t('addPage.methodFridgeCart'), icon: Camera },
            { id: 'receipt', label: t('addPage.methodReceipt'), icon: ReceiptText },
            { id: 'manual', label: t('addPage.methodManual'), icon: PencilLine },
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
                'flex max-md:min-h-10 items-center justify-center gap-1.5 rounded-[9px] px-2 py-2 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy sm:gap-2 sm:px-3 sm:text-sm',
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
                  <Trans
                    i18nKey="addPage.addedToInventory"
                    values={{ item: manualSuccessItem }}
                    components={{ strong: <strong /> }}
                  />
                </span>
              </div>
              <Button variant="forest" size="sm" onClick={onViewInventory}>
                {t('addPage.viewInventory')}
              </Button>
            </div>
          )}

          <Card className="p-4 sm:p-6">
            <ItemForm
              submitLabel={t('addPage.addToInventory')}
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
                  <Trans
                    i18nKey="addPage.addedItems"
                    count={addedCount}
                    values={{ count: addedCount }}
                    components={{ strong: <strong /> }}
                  />
                </span>
              </div>
              <Button variant="forest" size="sm" onClick={onViewInventory}>
                <span>{t('addPage.viewInventory')}</span>
                <ArrowRight size={14} />
              </Button>
            </div>
          )}

          <Card className="p-4 sm:p-6">
            <ScanUpload
              scanType={mode as ScanType}
              hideToggle
              onPreview={handlePreview}
            />
          </Card>

          {reviewItems !== null && (
            <section className="animate-fade-in space-y-3">
              {/* Sticky header keeping Add all / Discard visible while scrolling */}
              <div className="fv-sticky-subheader sticky z-20 rounded-[16px] border border-line bg-surface/95 p-3 shadow-[var(--shadow-float)] backdrop-blur-md sm:p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-navy sm:text-lg">
                      {reviewItems.length === 0 ? (
                        t('addPage.noItemsFound')
                      ) : (
                        <Trans
                          i18nKey="addPage.reviewTitle"
                          count={reviewItems.length}
                          values={{ count: reviewItems.length }}
                        />
                      )}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {reviewItems.length > 0
                        ? t('addPage.sortedHint')
                        : scanSummary || t('addPage.photoHint')}
                    </p>
                  </div>

                  {reviewItems.length > 0 && (
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={savingAll}
                        onClick={() => {
                          setReviewItems(null)
                          setScanSummary(null)
                          setExpandedRowId(null)
                          setExpandedIconId(null)
                        }}
                      >
                        {t('addPage.discard')}
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        data-sound="none"
                        disabled={savingAll}
                        onClick={handleAddAll}
                      >
                        {savingAll
                          ? t('addPage.adding')
                          : t('addPage.addAll', { n: reviewItems.length })}
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {saveError && (
                <div className="flex items-center gap-2 rounded-[12px] border border-urgent-border bg-urgent-soft px-4 py-3 text-xs font-medium text-urgent-soft-ink">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}

              {reviewItems.length === 0 ? (
                <Card className="p-6 text-center">
                  <p className="text-sm font-medium text-ink">{t('addPage.noFoodTitle')}</p>
                  <p className="mt-1 text-xs text-muted">{t('addPage.photoHint')}</p>
                </Card>
              ) : (
                <div ref={scanLayoutRef} className="space-y-2.5">
                  {reviewItems.map((item) => {
                    const isOpen = expandedRowId === item._localId
                    const iconOpen = expandedIconId === item._localId
                    const hasScore =
                      typeof item.confidence === 'number' && Number.isFinite(item.confidence)
                    const lowConfidence = hasScore && (item.confidence as number) < 70
                    const qtyDisplay = formatInventoryDisplay(
                      item.quantity,
                      item.unit,
                      item.package_size_quantity,
                      item.package_size_unit,
                    )

                    return (
                      <div key={item._localId} data-layout-key={`scan:${item._localId}`}>
                        <Card
                          className={[
                            'overflow-hidden transition-colors',
                            lowConfidence ? 'border-soon-border' : '',
                            isOpen ? 'ring-1 ring-primary-border' : '',
                          ].join(' ')}
                        >
                          {/* Compact row */}
                          <div className="flex items-center gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-4">
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedRowId(isOpen ? null : item._localId)
                                if (isOpen) setExpandedIconId(null)
                              }}
                              aria-expanded={isOpen}
                              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left sm:gap-3"
                            >
                              <FoodIcon
                                itemName={item.item_name}
                                category={item.category}
                                iconKey={item.icon_key}
                                size="sm"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p className="truncate text-sm font-semibold text-navy">
                                    {item.item_name}
                                  </p>
                                  {lowConfidence && (
                                    <span className="inline-flex items-center whitespace-nowrap rounded-full border border-soon-border bg-soon-soft px-2 py-0.5 text-[10px] font-semibold leading-none text-soon-soft-ink">
                                      {t('addPage.checkThis')}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 truncate text-xs text-muted">
                                  {qtyDisplay.primary}
                                  {qtyDisplay.secondary ? ` · ${qtyDisplay.secondary}` : ''}
                                </p>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                <ConfidenceRing score={item.confidence} size={36} />
                                <ChevronDown
                                  size={16}
                                  className={`text-muted transition-transform duration-200 ${
                                    isOpen ? 'rotate-180' : 'rotate-0'
                                  }`}
                                  aria-hidden="true"
                                />
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => removeItem(item._localId)}
                              aria-label={t('addPage.removeItemAria', { name: item.item_name })}
                              className="shrink-0 cursor-pointer rounded-[10px] p-2 text-muted hover:bg-urgent-soft hover:text-urgent-soft-ink"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>

                          {/* Expandable detail panel (2 columns on wide screens) */}
                          {isOpen && (
                            <div className="animate-fade-in border-t border-line bg-bg/40 p-4 space-y-3">
                              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                <label className="md:col-span-2 block">
                                  <span className="mb-1 block text-[11px] font-medium text-muted">
                                    {t('addPage.nameLabel')}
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
                                      {t('addPage.qtyLabel')}
                                    </span>
                                    <input
                                      type="number"
                                      min={0.001}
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
                                      {t('addPage.unitLabel')}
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

                                <label className="block">
                                  <span className="mb-1 block text-[11px] font-medium text-muted">
                                    {t('addPage.categoryLabel')}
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
                                        {getCategoryLabel(c)}
                                      </option>
                                    ))}
                                  </select>
                                </label>

                                <div className="md:col-span-2 grid grid-cols-2 gap-2">
                                  <label className="block">
                                    <span className="mb-1 block text-[11px] font-medium text-muted">
                                      {t('addPage.perUnitLabel', {
                                        unit: item.unit || t('addPage.unitFallback'),
                                      })}
                                    </span>
                                    <input
                                      type="number"
                                      min="0.001"
                                      step="any"
                                      placeholder={t('addPage.packageQtyPlaceholder')}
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
                                      {t('addPage.sizeUnitLabel')}
                                    </span>
                                    <input
                                      placeholder={t('addPage.sizeUnitPlaceholder')}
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
                                  <div className="mb-1 flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-medium text-muted">
                                      {t('addPage.expiresOnLabel')}
                                    </span>
                                    {item.expiration_date && item.expiration_is_estimated && (
                                      <span className="rounded-full border border-primary-border bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary-soft-ink">
                                        {t('addPage.estimated')}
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
                                </label>

                                <label className="block">
                                  <span className="mb-1 block text-[11px] font-medium text-muted">
                                    {t('addPage.boughtStoredLabel')}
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

                                <label className="block">
                                  <span className="mb-1 block text-[11px] font-medium text-muted">
                                    {t('addPage.storageLabel')}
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
                                        {getStorageLocationLabel(location)}
                                      </option>
                                    ))}
                                  </select>
                                </label>

                                <div className="flex items-center justify-between gap-3 rounded-[12px] border border-line bg-surface px-3.5 py-2.5">
                                  <div>
                                    <p className="text-[11px] font-medium text-ink">
                                      {t('addPage.alreadyOpened')}
                                    </p>
                                    <p className="mt-0.5 text-[10px] leading-snug text-muted">
                                      {t('addPage.openedShelfLife')}
                                    </p>
                                  </div>
                                  <Switch
                                    checked={item.is_opened}
                                    onChange={() =>
                                      updateItem(item._localId, { is_opened: !item.is_opened })
                                    }
                                    label={t('addPage.markOpenedAria', { name: item.item_name })}
                                  />
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedIconId(iconOpen ? null : item._localId)
                                  }
                                  className="cursor-pointer text-xs font-medium text-navy hover:underline"
                                >
                                  {iconOpen
                                    ? t('addPage.hideIconPicker')
                                    : t('addPage.changeIcon')}
                                </button>
                                <span className="text-[11px] text-muted">
                                  <Trans
                                    i18nKey="addPage.aiConfidence"
                                    values={{
                                      value: hasScore
                                        ? `${Math.round(item.confidence as number)}%`
                                        : t('addPage.unknown'),
                                    }}
                                    components={{
                                      strong: <strong className="font-semibold text-ink" />,
                                    }}
                                  />
                                </span>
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
