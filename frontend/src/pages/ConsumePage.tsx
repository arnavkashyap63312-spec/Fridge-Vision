import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Info,
  Loader2,
  PencilLine,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import {
  aiErrorCopy,
  calculateConsume,
  confirmConsume,
  estimateDish,
  listItems,
  previewConsume,
  undoConsume,
  updatePackageSize,
} from '../api/client'
import { useSoundEffects } from '../context/useSoundEffects'
import type {
  ConsumeDishIngredientRow,
  ConsumePreviewEntry,
  ConsumeUndoSnapshot,
  FridgeItem,
} from '../api/types'
import ConsumeReviewCard, {
  type ConsumeEntryItem,
  type ConsumeReviewEntry,
  type ConsumeRow,
} from '../components/ConsumeReviewCard'
import DishEstimateCard, { type DishAddRow } from '../components/DishEstimateCard'
import ConsumeHowToTour from '../components/ConsumeHowTo'
import FoodIcon from '../components/FoodIcon'
import HowToHelpButton from '../components/HowToHelpButton'
import MobileSettingsButton from '../components/MobileSettingsButton'
import { Button, Card, inputClassName } from '../components/ui'
import { useTranslation } from 'react-i18next'
import { usePageHowTo } from '../hooks/usePageHowTo'
import { normalizeCategory } from '../utils/categories'
import { formatInventoryDisplay, formatQuantityUnit } from '../utils/format'
import { CONSUME_HOWTO_STORAGE_KEY } from '../utils/howTo'

interface Props {
  onOpenSettings?: () => void
  onNavigateToAdd?: () => void
}

interface ConsumeChange {
  itemId: string
  name: string
  category: string
  iconKey: string | null
  unit: string
  packageSizeQuantity?: number | null
  packageSizeUnit?: string | null
  quantityBefore: number
  quantityAfter: number
  displayBefore?: string | null
  displayAfter?: string | null
  displayEaten?: string | null
  removed: boolean
}

interface ConfirmedState {
  changes: ConsumeChange[]
  snapshots: ConsumeUndoSnapshot[]
  backupEntries: ConsumeReviewEntry[]
  backupText: string
}

const LAST_CONFIRMATION_KEY = 'fv_consume_last_confirmation_v1'
const MAX_TEXT_LENGTH = 600

function roundAmount(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000
}

function parseAmountInput(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') return null
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isValidEntryItem(value: unknown): value is ConsumeEntryItem {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.category === 'string' &&
    (value.iconKey === null || typeof value.iconKey === 'string') &&
    typeof value.unit === 'string' &&
    typeof value.quantity === 'number' &&
    Number.isFinite(value.quantity) &&
    (value.expirationDate === null || typeof value.expirationDate === 'string') &&
    (value.packageSizeQuantity === undefined ||
      value.packageSizeQuantity === null ||
      typeof value.packageSizeQuantity === 'number') &&
    (value.packageSizeUnit === undefined ||
      value.packageSizeUnit === null ||
      typeof value.packageSizeUnit === 'string')
  )
}

function isValidReviewEntry(value: unknown): value is ConsumeReviewEntry {
  if (!isRecord(value)) return false
  return (
    typeof value.localId === 'string' &&
    typeof value.spokenText === 'string' &&
    (value.itemId === null || typeof value.itemId === 'string') &&
    (value.fallbackItem === null || isValidEntryItem(value.fallbackItem)) &&
    typeof value.amountInput === 'string' &&
    typeof value.unitInput === 'string' &&
    (value.clarification === null || typeof value.clarification === 'string') &&
    typeof value.unsure === 'boolean' &&
    Array.isArray(value.alternativeItemIds) &&
    value.alternativeItemIds.every((id) => typeof id === 'string') &&
    (value.suggestedItemId === null || typeof value.suggestedItemId === 'string') &&
    (value.suggestionReason === null || typeof value.suggestionReason === 'string')
  )
}

function isValidChange(value: unknown): value is ConsumeChange {
  if (!isRecord(value)) return false
  return (
    typeof value.itemId === 'string' &&
    typeof value.name === 'string' &&
    typeof value.category === 'string' &&
    (value.iconKey === null || typeof value.iconKey === 'string') &&
    typeof value.unit === 'string' &&
    typeof value.quantityBefore === 'number' &&
    Number.isFinite(value.quantityBefore) &&
    typeof value.quantityAfter === 'number' &&
    Number.isFinite(value.quantityAfter) &&
    typeof value.removed === 'boolean'
  )
}

function isValidSnapshot(value: unknown): value is ConsumeUndoSnapshot {
  if (!isRecord(value)) return false
  return (
    typeof value.item_id === 'string' &&
    typeof value.quantity_before === 'number' &&
    Number.isFinite(value.quantity_before) &&
    typeof value.is_consumed_before === 'boolean' &&
    typeof value.quantity_after === 'number' &&
    Number.isFinite(value.quantity_after) &&
    typeof value.is_consumed_after === 'boolean'
  )
}

function readLastConfirmation(): ConfirmedState | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(LAST_CONFIRMATION_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return null
    const { changes, snapshots, backupEntries, backupText } = parsed
    if (
      !Array.isArray(changes) ||
      changes.length === 0 ||
      !changes.every(isValidChange) ||
      !Array.isArray(snapshots) ||
      snapshots.length === 0 ||
      !snapshots.every(isValidSnapshot)
    ) {
      return null
    }
    return {
      changes,
      snapshots,
      backupEntries: Array.isArray(backupEntries)
        ? backupEntries.filter(isValidReviewEntry)
        : [],
      backupText: typeof backupText === 'string' ? backupText : '',
    }
  } catch {
    return null
  }
}

function writeLastConfirmation(state: ConfirmedState | null): void {
  try {
    if (state) {
      window.sessionStorage.setItem(LAST_CONFIRMATION_KEY, JSON.stringify(state))
    } else {
      window.sessionStorage.removeItem(LAST_CONFIRMATION_KEY)
    }
  } catch {
    // Session storage can be unavailable; undo still works until this page unmounts.
  }
}

function mapPreviewEntry(
  entry: ConsumePreviewEntry,
  index: number,
  fallbackSpokenText: string,
): ConsumeReviewEntry {
  const hasItem =
    Boolean(entry.item_id) &&
    Boolean(entry.item_name) &&
    entry.unit !== null &&
    entry.quantity_before !== null &&
    Number.isFinite(entry.quantity_before)
  const fallbackItem: ConsumeEntryItem | null = hasItem
    ? {
        id: entry.item_id as string,
        name: entry.item_name as string,
        category: normalizeCategory(entry.category ?? 'Other'),
        iconKey: entry.icon_key ?? null,
        unit: entry.unit as string,
        quantity: entry.quantity_before as number,
        expirationDate: null,
        packageSizeQuantity: entry.package_size_quantity ?? null,
        packageSizeUnit: entry.package_size_unit ?? null,
      }
    : null
  const requestedAmount =
    entry.requested_quantity !== undefined && entry.requested_quantity !== null
      ? String(entry.requested_quantity)
      : entry.status === 'ready' && entry.amount_consumed !== null
        ? String(entry.amount_consumed)
        : ''
  const requestedUnit =
    entry.requested_unit?.trim() ||
    entry.display_unit?.trim() ||
    fallbackItem?.unit ||
    ''

  return {
    localId: `consume-${Date.now()}-${index}`,
    spokenText: entry.spoken_text || fallbackSpokenText,
    itemId: fallbackItem ? fallbackItem.id : null,
    fallbackItem,
    amountInput: requestedAmount,
    unitInput: requestedUnit,
    convertedAmount:
      entry.status === 'ready' && entry.amount_consumed !== null
        ? entry.amount_consumed
        : null,
    quantityAfter:
      entry.status === 'ready' && entry.quantity_after !== null
        ? entry.quantity_after
        : null,
    displayUnit: entry.display_unit ?? null,
    displayBefore: entry.display_before ?? null,
    displayAmount: entry.display_amount ?? null,
    displayAfter: entry.display_after ?? null,
    needsPackageSize: Boolean(entry.needs_package_size),
    needsConversion: Boolean(entry.needs_conversion),
    suggestedPackageUnit: entry.suggested_package_unit ?? null,
    clarification: entry.clarification,
    unsure: entry.unsure,
    alternativeItemIds: fallbackItem ? entry.alternative_item_ids ?? [] : [],
    suggestedItemId: fallbackItem ? entry.suggested_item_id ?? null : null,
    suggestionReason: fallbackItem ? entry.suggestion_reason ?? null : null,
  }
}

function mapDishEstimateEntry(
  row: ConsumeDishIngredientRow,
  index: number,
): ConsumeReviewEntry {
  const amount = row.requested_quantity ?? row.amount_consumed
  return {
    localId: `dish-estimate-${Date.now()}-${index}`,
    spokenText: row.name,
    itemId: row.matched_item_id ?? null,
    fallbackItem: null,
    amountInput: amount !== null ? String(amount) : '',
    unitInput: row.requested_unit ?? row.matched_item_unit ?? '',
    convertedAmount: row.amount_consumed,
    quantityAfter: null,
    displayUnit: null,
    displayBefore: null,
    displayAmount: null,
    displayAfter: null,
    needsPackageSize: Boolean(row.needs_package_size),
    needsConversion: Boolean(row.needs_conversion),
    suggestedPackageUnit: row.suggested_package_unit ?? null,
    clarification: row.status_message ?? null,
    unsure: row.amount_consumed === null,
    alternativeItemIds: [],
    suggestedItemId: null,
    suggestionReason: null,
  }
}

function PillToggle({
  active,
  label,
  onClick,
}: {
  active: boolean
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={[
        'inline-flex max-md:min-h-11 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors',
        active
          ? 'border-[#AEB99A] bg-[#AEB99A] text-ink'
          : 'border-line bg-surface text-ink hover:bg-surface-hover',
      ].join(' ')}
    >
      {active && <Check size={11} className="shrink-0" />}
      {label}
    </button>
  )
}

export default function ConsumePage({ onOpenSettings, onNavigateToAdd }: Props) {
  const { t, i18n } = useTranslation()
  const exampleText = t('consumePage.exampleText')
  const { playSound } = useSoundEffects()
  const { showHowTo, openHowTo, closeHowTo } = usePageHowTo(CONSUME_HOWTO_STORAGE_KEY)

  const [text, setText] = useState('')
  const [dishMode, setDishMode] = useState(false)
  const [outsideFridge, setOutsideFridge] = useState(false)
  const [uncheckIds, setUncheckIds] = useState<Set<string>>(new Set())
  const [matching, setMatching] = useState(false)
  const matchingRef = useRef(false)
  const [matchError, setMatchError] = useState<string | null>(null)
  const [entries, setEntries] = useState<ConsumeReviewEntry[] | null>(null)
  const [submittedText, setSubmittedText] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const [undoneNotice, setUndoneNotice] = useState<string | null>(null)
  const [undoing, setUndoing] = useState(false)
  const [undoError, setUndoError] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState<ConfirmedState | null>(() => readLastConfirmation())

  const [inventory, setInventory] = useState<FridgeItem[]>([])
  const [inventoryLoaded, setInventoryLoaded] = useState(false)
  const [inventoryError, setInventoryError] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const updateConfirmed = useCallback((next: ConfirmedState | null) => {
    setConfirmed(next)
    writeLastConfirmation(next)
  }, [])

  const refreshInventory = useCallback(async () => {
    try {
      const items = await listItems()
      setInventory(items.filter((item) => !item.is_consumed))
      setInventoryError(null)
    } catch (err) {
      setInventoryError(
        (err as Error).message || t('consumePage.inventoryLoadError'),
      )
    } finally {
      setInventoryLoaded(true)
    }
  }, [t])

  const resetReview = useCallback((keepText = true) => {
    setEntries(null)
    setSubmittedText(null)
    setUncheckIds(new Set())
    setConfirmError(null)
    setUndoneNotice(null)
    if (!keepText) setText('')
  }, [])

  const toggleIncluded = (localId: string) => {
    setUncheckIds((prev) => {
      const next = new Set(prev)
      if (next.has(localId)) next.delete(localId)
      else next.add(localId)
      return next
    })
  }

  const updateDishMode = (next: boolean) => {
    if (next === dishMode) return
    setDishMode(next)
    setOutsideFridge(false)
    resetReview()
  }

  useEffect(() => {
    void refreshInventory()
  }, [refreshInventory])

  const pickerItems = useMemo<ConsumeEntryItem[]>(
    () =>
      inventory
        .filter((item) => item.quantity > 0)
        .map((item) => ({
          id: item.id,
          name: item.item_name,
          category: normalizeCategory(item.category),
          iconKey: item.icon_key ?? null,
          unit: item.unit,
          quantity: item.quantity,
          expirationDate: item.expiration_date ?? null,
          packageSizeQuantity: item.package_size_quantity ?? null,
          packageSizeUnit: item.package_size_unit ?? null,
        }))
        .sort(
          (a, b) =>
            a.name.localeCompare(b.name) ||
            (a.expirationDate ?? '').localeCompare(b.expirationDate ?? '') ||
            a.id.localeCompare(b.id),
        ),
    [inventory],
  )

  const rows = useMemo<ConsumeRow[]>(() => {
    if (!entries) return []
    const byId = new Map(pickerItems.map((item) => [item.id, item]))

    const base = entries.map((entry) => {
      const item = entry.itemId
        ? byId.get(entry.itemId) ??
          (entry.fallbackItem?.id === entry.itemId ? entry.fallbackItem : null)
        : null
      const included = !outsideFridge || !uncheckIds.has(entry.localId)
      const amount = parseAmountInput(entry.amountInput)
      const isSameUnit =
        item !== null &&
        (entry.unitInput.trim().toLowerCase() === item.unit.trim().toLowerCase() ||
          entry.unitInput.trim() === '')
      // Converted amount in the item's stored unit (from backend Python unit converter)
      const convertedAmount =
        entry.convertedAmount !== null
          ? entry.convertedAmount
          : isSameUnit
            ? amount
            : null

      let amountError: string | null = null
      let individualReady = false

      if (item && entry.amountInput.trim() !== '') {
        if (amount === null || amount <= 0) {
          amountError = t('consumePage.amountGreaterThanZero')
        } else if (entry.needsPackageSize) {
          individualReady = false
        } else if (convertedAmount !== null) {
          if (convertedAmount > item.quantity + 1e-4) {
            const avail = entry.displayBefore ?? formatQuantityUnit(item.quantity, item.unit)
            amountError = t('consumePage.onlyHave', {
              available: avail,
              name: item.name,
            })
          } else {
            individualReady = true
          }
        } else if (entry.needsConversion || entry.unsure) {
          individualReady = false
        }
      }

      return {
        entry,
        item,
        amount,
        convertedAmount,
        amountError,
        individualReady,
        included,
      }
    })

    const totals = new Map<string, number>()
    for (const row of base) {
      if (row.item && row.included && row.individualReady && row.convertedAmount !== null) {
        totals.set(
          row.item.id,
          Math.round(((totals.get(row.item.id) ?? 0) + row.convertedAmount) * 1e6) / 1e6,
        )
      }
    }

    return base.map(({ entry, item, amount, convertedAmount, amountError, individualReady, included }) => {
      if (!item) {
        return {
          entry,
          item: null,
          amount: null,
          convertedAmount: null,
          amountError: null,
          overflowError: null,
          ready: false,
          included,
          remaining: null,
          displayBefore: null,
          displayAfter: null,
          question: null,
          suggested: null,
          suggestionReason: null,
          alternatives: [],
        }
      }

      const total = totals.get(item.id) ?? 0
      const overflowError =
        individualReady && total > item.quantity + 1e-4
          ? t('consumePage.togetherAddUp', {
              name: item.name,
              total: formatQuantityUnit(total, item.unit),
              available: formatQuantityUnit(item.quantity, item.unit),
            })
          : null
      const ready = included && individualReady && !overflowError
      const rawRemaining = ready ? Math.max(0, Math.round((item.quantity - total) * 1e6) / 1e6) : null
      const remaining = rawRemaining !== null && rawRemaining <= 1e-5 ? 0 : rawRemaining
      const invDisp = formatInventoryDisplay(
        item.quantity,
        item.unit,
        item.packageSizeQuantity,
        item.packageSizeUnit,
      )
      const question =
        !ready && !amountError && !overflowError
          ? entry.clarification?.trim() ||
            t('consumePage.howMuchEaten', {
              name: item.name,
              available: invDisp.primary,
            })
          : null

      const lookup = (id: string | null): ConsumeEntryItem | null => {
        if (!id) return null
        return (
          byId.get(id) ?? (entry.fallbackItem?.id === id ? entry.fallbackItem : null)
        )
      }
      const suggested = lookup(entry.suggestedItemId)
      const alternativeIds: string[] = []
      for (const id of [entry.suggestedItemId, ...entry.alternativeItemIds]) {
        if (
          id &&
          id !== item.id &&
          id !== entry.suggestedItemId &&
          !alternativeIds.includes(id)
        ) {
          alternativeIds.push(id)
        }
      }
      const alternatives = alternativeIds
        .map(lookup)
        .filter((candidate): candidate is ConsumeEntryItem => candidate !== null)

      return {
        entry,
        item,
        amount,
        convertedAmount,
        amountError,
        overflowError,
        ready,
        included,
        remaining,
        displayBefore: entry.displayBefore ?? invDisp.primary,
        displayAfter: entry.displayAfter ?? null,
        question,
        suggested,
        suggestionReason: entry.suggestionReason,
        alternatives,
      }
    })
  }, [entries, pickerItems, outsideFridge, uncheckIds, t])

  const activeRows = rows.filter((row) => row.item !== null)
  const includedRows = activeRows.filter((row) => row.included)
  const pendingRows = includedRows.filter((row) => !row.ready)
  const readyRows = includedRows.filter((row) => row.ready)
  const excludedRows = activeRows.filter((row) => !row.included)
  const notFoundRows = rows.filter((row) => row.item === null)
  const readyItemIds = new Set(readyRows.map((row) => row.item!.id))
  const removedItemIds = new Set(
    readyRows.filter((row) => (row.remaining ?? 1) <= 0).map((row) => row.item!.id),
  )
  const canConfirm =
    readyRows.length > 0 && pendingRows.length === 0 && !confirming

  const resetMessages = () => {
    setMatchError(null)
    setConfirmError(null)
    setUndoError(null)
  }

  const handleMatch = async () => {
    const cleaned = text.trim()
    if (!cleaned || matchingRef.current) {
      if (!cleaned) playSound('error')
      return
    }
    matchingRef.current = true
    setMatching(true)
    resetMessages()
    setUndoneNotice(null)
    setEntries(null)
    setSubmittedText(null)
    setUncheckIds(new Set())

    try {
      if (dishMode) {
        const response = await estimateDish(cleaned, outsideFridge ? 'elsewhere' : 'fridge', i18n.language)
        setSubmittedText(`${response.dish_name} — ${cleaned}`)
        setEntries(response.ingredients.map(mapDishEstimateEntry))
      } else {
        const response = await previewConsume(cleaned, i18n.language)
        setSubmittedText(cleaned)
        const fallbackSpokenText = t('consumePage.thatFood')
        setEntries(
          response.entries.map((entry, index) =>
            mapPreviewEntry(entry, index, fallbackSpokenText),
          ),
        )
      }
      playSound('scanDone')
      void refreshInventory()
    } catch (err) {
      setMatchError(aiErrorCopy(err).message)
      playSound('error')
    } finally {
      matchingRef.current = false
      setMatching(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void handleMatch()
  }

  const handleCancelReview = () => {
    setEntries(null)
    setSubmittedText(null)
    setConfirmError(null)
    setUndoneNotice(null)
  }

  const recalcEntry = useCallback(
    async (localId: string, itemId: string, amountStr: string, unit: string) => {
      const parsed = parseAmountInput(amountStr)
      if (parsed === null || parsed <= 0 || !unit.trim()) return
      try {
        const res = await calculateConsume({
          item_id: itemId,
          requested_quantity: parsed,
          requested_unit: unit.trim(),
        })
        setEntries((prev) =>
          prev
            ? prev.map((entry) => {
                if (entry.localId !== localId || entry.itemId !== itemId) return entry
                if (entry.amountInput !== amountStr || entry.unitInput !== unit) return entry
                return {
                  ...entry,
                  convertedAmount: res.status === 'ready' ? res.amount_consumed : null,
                  quantityAfter: res.status === 'ready' ? res.quantity_after : null,
                  displayUnit: res.display_unit,
                  displayBefore: res.display_before,
                  displayAmount: res.display_amount,
                  displayAfter: res.display_after,
                  needsPackageSize: res.needs_package_size,
                  needsConversion: res.needs_conversion,
                  suggestedPackageUnit: res.suggested_package_unit,
                  unsure: res.status !== 'ready',
                  clarification: res.message,
                }
              })
            : prev,
        )
      } catch {
        // Keep current state if backend calculation temporarily fails
      }
    },
    [],
  )

  const handlePick = (localId: string, itemId: string | null) => {
    const picked = itemId ? pickerItems.find((candidate) => candidate.id === itemId) : null
    setEntries((prev) =>
      prev
        ? prev.map((entry) => {
            if (entry.localId !== localId) return entry
            if (itemId === null) {
              return {
                ...entry,
                itemId: null,
                fallbackItem: null,
                amountInput: '',
                unitInput: '',
                convertedAmount: null,
                quantityAfter: null,
                displayUnit: null,
                displayBefore: null,
                displayAmount: null,
                displayAfter: null,
                needsPackageSize: false,
                needsConversion: false,
                suggestedPackageUnit: null,
                clarification: null,
                unsure: false,
                alternativeItemIds: [],
                suggestedItemId: null,
                suggestionReason: null,
              }
            }
            if (entry.itemId === itemId) return entry
            const candidates = [entry.suggestedItemId, ...entry.alternativeItemIds].filter(
              (id): id is string => Boolean(id),
            )
            const keepSuggestion = candidates.includes(itemId)
            return {
              ...entry,
              itemId,
              fallbackItem: null,
              amountInput: '',
              unitInput: picked?.unit ?? '',
              convertedAmount: null,
              quantityAfter: null,
              displayUnit: null,
              displayBefore: null,
              displayAmount: null,
              displayAfter: null,
              needsPackageSize: false,
              needsConversion: false,
              suggestedPackageUnit: null,
              clarification: null,
              unsure: false,
              suggestedItemId: keepSuggestion ? entry.suggestedItemId : null,
              suggestionReason: keepSuggestion ? entry.suggestionReason : null,
              alternativeItemIds: keepSuggestion ? entry.alternativeItemIds : [],
            }
          })
        : prev,
    )
    setConfirmError(null)
  }

  const handleAmount = (localId: string, value: string) => {
    let targetItemId: string | null = null
    let targetUnit = ''
    setEntries((prev) =>
      prev
        ? prev.map((entry) => {
            if (entry.localId !== localId) return entry
            targetItemId = entry.itemId
            targetUnit = entry.unitInput
            return {
              ...entry,
              amountInput: value,
              convertedAmount: null,
              quantityAfter: null,
              displayAfter: null,
              needsPackageSize: false,
              needsConversion: false,
              unsure: false,
              clarification: null,
            }
          })
        : prev,
    )
    setConfirmError(null)
    if (targetItemId && value.trim() !== '') {
      void recalcEntry(localId, targetItemId, value, targetUnit)
    }
  }

  const handleUnitChange = (localId: string, nextUnit: string) => {
    let targetItemId: string | null = null
    let targetAmount = ''
    setEntries((prev) =>
      prev
        ? prev.map((entry) => {
            if (entry.localId !== localId) return entry
            targetItemId = entry.itemId
            targetAmount = entry.amountInput
            return {
              ...entry,
              unitInput: nextUnit,
              convertedAmount: null,
              quantityAfter: null,
              displayAfter: null,
              needsPackageSize: false,
              needsConversion: false,
              unsure: false,
              clarification: null,
            }
          })
        : prev,
    )
    setConfirmError(null)
    if (targetItemId && targetAmount.trim() !== '') {
      void recalcEntry(localId, targetItemId, targetAmount, nextUnit)
    }
  }

  const handleSavePackageSize = async (
    localId: string,
    itemId: string,
    pkgQty: number,
    pkgUnit: string,
  ) => {
    await updatePackageSize(itemId, pkgQty, pkgUnit)
    await refreshInventory()
    const current = entries?.find((entry) => entry.localId === localId)
    if (current && current.amountInput.trim() !== '') {
      await recalcEntry(localId, itemId, current.amountInput, current.unitInput)
    }
  }

  const handleRemove = (localId: string) => {
    setEntries((prev) => (prev ? prev.filter((entry) => entry.localId !== localId) : prev))
    setConfirmError(null)
  }

  // Dish estimates ("I ate 2 slices of pizza") become normal review rows so the
  // same validation, confirm and undo path handles them.
  const handleAddDishRows = (rows: DishAddRow[]) => {
    const stamp = Date.now()
    setEntries((prev) => [
      ...(prev ?? []),
      ...rows.map((row, index) => ({
        localId: `dish-${stamp}-${index}`,
        spokenText: t('consumePage.fromDish', { name: row.name }),
        itemId: row.itemId,
        fallbackItem: null,
        amountInput: String(row.amount),
        unitInput: row.unit,
        convertedAmount: row.amount,
        quantityAfter: null,
        displayUnit: null,
        displayBefore: null,
        displayAmount: row.displayAmount,
        displayAfter: null,
        needsPackageSize: false,
        needsConversion: false,
        suggestedPackageUnit: null,
        clarification: null,
        unsure: false,
        alternativeItemIds: [],
        suggestedItemId: null,
        suggestionReason: null,
      })),
    ])
    setConfirmError(null)
  }

  const handleConfirm = async () => {
    if (!entries || confirming || !canConfirm) return
    const updates = readyRows.map((row) => ({
      item_id: row.item!.id,
      amount_consumed: Math.round((row.convertedAmount ?? row.amount!) * 1e6) / 1e6,
    }))
    setConfirming(true)
    setConfirmError(null)

    try {
      const response = await confirmConsume(updates)
      const updatedById = new Map(response.updated_items.map((item) => [item.id, item]))
      const rowByItemId = new Map(readyRows.map((row) => [row.item!.id, row]))
      const changes: ConsumeChange[] = response.undo.map((snapshot) => {
        const item = updatedById.get(snapshot.item_id)
        const row = rowByItemId.get(snapshot.item_id)
        const beforeDisp = row?.displayBefore ?? (
          item
            ? formatInventoryDisplay(
                snapshot.quantity_before,
                item.unit,
                item.package_size_quantity,
                item.package_size_unit,
              ).primary
            : null
        )
        const afterDisp = row?.displayAfter ?? (
          item
            ? formatInventoryDisplay(
                snapshot.quantity_after,
                item.unit,
                item.package_size_quantity,
                item.package_size_unit,
              ).primary
            : null
        )
        return {
          itemId: snapshot.item_id,
          name: item?.item_name ?? t('consumePage.itemFallback'),
          category: normalizeCategory(item?.category ?? 'Other'),
          iconKey: item?.icon_key ?? null,
          unit: item?.unit ?? '',
          packageSizeQuantity: item?.package_size_quantity ?? null,
          packageSizeUnit: item?.package_size_unit ?? null,
          quantityBefore: snapshot.quantity_before,
          quantityAfter: snapshot.quantity_after,
          displayBefore: beforeDisp,
          displayAfter: afterDisp,
          displayEaten: row?.entry.displayAmount ?? null,
          removed: snapshot.quantity_after <= 0,
        }
      })
      const nextConfirmed: ConfirmedState = {
        changes,
        snapshots: response.undo,
        backupEntries: entries,
        backupText: submittedText ?? text,
      }
      updateConfirmed(nextConfirmed)
      setEntries(null)
      setSubmittedText(null)
      setText('')
      setUndoneNotice(null)
      playSound(changes.some((change) => change.removed) ? 'delete' : 'editSave')
      void refreshInventory()
    } catch (err) {
      setConfirmError(
        (err as Error).message || t('consumePage.confirmErrorFallback'),
      )
      playSound('error')
      void refreshInventory()
    } finally {
      setConfirming(false)
    }
  }

  const handleUndo = async () => {
    if (!confirmed || undoing) return
    setUndoing(true)
    setUndoError(null)

    try {
      await undoConsume(confirmed.snapshots)
      playSound('add')
      await refreshInventory()
      const backupEntries = confirmed.backupEntries
      const backupText = confirmed.backupText
      updateConfirmed(null)
      setConfirmError(null)
      setSubmittedText(backupText || null)
      setText(backupText)
      setEntries(backupEntries)
      setUndoneNotice(t('consumePage.undoneNotice'))
    } catch (err) {
      setUndoError((err as Error).message || t('consumePage.undoErrorFallback'))
      playSound('error')
      void refreshInventory()
    } finally {
      setUndoing(false)
    }
  }

  const handleLogAnother = () => {
    updateConfirmed(null)
    setUndoError(null)
    setConfirmError(null)
    setUndoneNotice(null)
    setEntries(null)
    setSubmittedText(null)
    setText('')
    setDishMode(false)
    setOutsideFridge(false)
    setUncheckIds(new Set())
    window.setTimeout(() => textareaRef.current?.focus(), 0)
  }

  const inventoryIsEmpty =
    inventoryLoaded && !inventoryError && inventory.length === 0

  return (
    <div className="mx-auto max-w-2xl space-y-4 sm:space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-semibold leading-none tracking-[-0.02em] text-navy sm:text-4xl">
            {t('consumePage.title')}
          </h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            {dishMode
              ? t('consumePage.subtitleDish')
              : t('consumePage.subtitle')}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <HowToHelpButton
            onClick={openHowTo}
            label={t('consumePage.replayHowTo')}
            className="max-md:h-10 max-md:w-10"
          />
          <MobileSettingsButton onClick={onOpenSettings} />
        </div>
      </div>

      {inventoryError && !confirmed && (
        <div className="animate-fade-in flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-soon-border bg-soon-soft px-4 py-3 text-xs text-soon-soft-ink">
          <span className="flex items-start gap-2">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>
              {t('consumePage.inventoryRefreshError', { error: inventoryError })}
            </span>
          </span>
          <button
            type="button"
            onClick={() => void refreshInventory()}
            className="cursor-pointer rounded-full border border-soon-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-soon-soft-ink transition-colors hover:brightness-95"
          >
            {t('consumePage.retry')}
          </button>
        </div>
      )}

      {confirmed ? (
        <Card className="animate-fade-in overflow-hidden">
          <div className="space-y-3 p-4 sm:space-y-4 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-forest-border bg-forest-soft text-forest-soft-ink">
                <CheckCircle2 size={22} />
              </span>
              <div>
                <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-navy">
                  {t('consumePage.mealRecorded')}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {t('consumePage.fridgeUpdated')}
                </p>
              </div>
            </div>

            <ul className="divide-y divide-line rounded-[14px] border border-line bg-bg/50 px-4">
              {confirmed.changes.map((change) => {
                const eaten = Math.max(
                  0,
                  roundAmount(change.quantityBefore - change.quantityAfter),
                )
                return (
                  <li key={change.itemId} className="flex items-center gap-3 py-3">
                    <FoodIcon
                      itemName={change.name}
                      category={change.category}
                      iconKey={change.iconKey}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {change.name}
                        {change.removed && (
                          <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-[0.05em] text-forest-soft-ink">
                            {t('consumePage.removedBadge')}
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {t('consumePage.eatenLabel', {
                          amount:
                            change.displayEaten ??
                            formatQuantityUnit(eaten, change.unit),
                        })}
                      </p>
                    </div>
                    <div className="shrink-0 text-right text-xs tabular-nums">
                      <span className="text-muted">
                        {change.displayBefore ?? formatQuantityUnit(change.quantityBefore, change.unit)}
                      </span>
                      <span className="mx-1.5 text-muted" aria-hidden="true">
                        →
                      </span>
                      <span
                        className={
                          change.removed
                            ? 'font-semibold text-forest-soft-ink'
                            : 'font-semibold text-navy'
                        }
                      >
                        {change.displayAfter ?? formatQuantityUnit(change.quantityAfter, change.unit)}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>

            {undoError && (
              <div
                role="alert"
                className="animate-fade-in flex items-start gap-2 rounded-[12px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs text-urgent-soft-ink"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold">{t('consumePage.undoErrorTitle')}</p>
                  <p className="mt-0.5">{undoError}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
              <Button
                variant="secondary"
                data-sound="none"
                disabled={undoing}
                onClick={() => void handleUndo()}
              >
                {undoing ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>{t('consumePage.undoing')}</span>
                  </>
                ) : (
                  <>
                    <RotateCcw size={15} />
                    <span>{t('consumePage.undo')}</span>
                  </>
                )}
              </Button>
              <Button variant="primary" data-sound="open" onClick={handleLogAnother}>
                <Plus size={16} />
                <span>{t('consumePage.logAnotherMeal')}</span>
              </Button>
            </div>
            <p className="text-[11px] text-muted">
              {t('consumePage.undoHint')}
            </p>
          </div>
        </Card>
      ) : inventoryIsEmpty ? (
        <Card className="animate-fade-in p-5 text-center sm:p-8">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border border-line bg-bg text-muted">
            <Sparkles size={20} />
          </span>
          <h2 className="mt-3 font-display text-xl font-semibold tracking-[-0.01em] text-navy">
            {t('consumePage.fridgeEmptyTitle')}
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            {t('consumePage.fridgeEmptyDesc')}
          </p>
          {onNavigateToAdd && (
            <Button variant="primary" className="mt-4" onClick={onNavigateToAdd}>
              <Plus size={16} />
              <span>{t('consumePage.addItem')}</span>
            </Button>
          )}
        </Card>
      ) : entries === null ? (
        <>
          <Card className="p-4 sm:p-6">
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label
                  htmlFor="consume-text"
                  className="block font-display text-lg font-semibold tracking-[-0.01em] text-navy"
                >
                  {t('consumePage.whatDidYouEat')}
                </label>
                <p id="consume-hint" className="mt-0.5 text-xs text-muted">
                  {t('consumePage.whatDidYouEatHint')}
                </p>
              </div>

              <textarea
                ref={textareaRef}
                id="consume-text"
                rows={3}
                maxLength={MAX_TEXT_LENGTH}
                placeholder={
                  dishMode ? t('consumePage.dishPlaceholder') : exampleText
                }
                aria-describedby="consume-hint"
                disabled={matching}
                value={text}
                onChange={(event) => {
                  setText(event.target.value)
                  if (matchError) setMatchError(null)
                }}
                onKeyDown={(event) => {
                  if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                    event.preventDefault()
                    void handleMatch()
                  }
                }}
                className={`${inputClassName} min-h-[96px] resize-y leading-relaxed sm:min-h-[104px]`}
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <PillToggle
                  active={dishMode}
                  label={t('consumePage.ateADish')}
                  onClick={() => updateDishMode(!dishMode)}
                />
                {dishMode && (
                  <PillToggle
                    active={outsideFridge}
                    label={t('consumePage.someCameFromOutside')}
                    onClick={() => setOutsideFridge(!outsideFridge)}
                  />
                )}
                {outsideFridge && (
                  <p className="mt-0.5 text-[11px] text-muted">
                    {t('consumePage.youCanUncheck')}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {!text.trim() ? (
                  <button
                    type="button"
                    disabled={matching}
                    onClick={() => {
                      setText(exampleText)
                      setMatchError(null)
                      textareaRef.current?.focus()
                    }}
                    className="cursor-pointer rounded-full border border-dashed border-line-strong bg-bg px-2.5 py-1 text-left text-[11px] font-medium text-muted transition-colors hover:border-primary-border hover:bg-primary-soft hover:text-primary-soft-ink disabled:opacity-50"
                  >
                    {t('consumePage.tryExample', { example: exampleText })}
                  </button>
                ) : (
                  <span className="text-[11px] text-muted">
                    {t('consumePage.pressEnterPrefix')}{' '}
                    <kbd className="rounded border border-line bg-bg px-1">⌘</kbd>/
                    <kbd className="rounded border border-line bg-bg px-1">Ctrl</kbd>{' '}
                    {t('consumePage.pressEnterSuffix')}
                  </span>
                )}
                <span className="ml-auto text-[11px] tabular-nums text-muted">
                  {text.length}/{MAX_TEXT_LENGTH}
                </span>
              </div>

              {matchError && (
                <div
                  role="alert"
                  className="animate-fade-in flex items-start gap-2 rounded-[12px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs text-urgent-soft-ink"
                >
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{t('consumePage.matchErrorTitle')}</p>
                    <p className="mt-0.5">{matchError}</p>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleMatch()}
                      disabled={matching || !text.trim()}
                      className="mt-2"
                    >
                      <RotateCcw size={13} />
                      <span>{t('consumePage.tryAgain')}</span>
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <p className="text-xs text-muted">
                  {t('consumePage.aiDisclaimer')}
                </p>
                <Button
                  type="submit"
                  variant="primary"
                  data-sound="scan"
                  disabled={!text.trim() || matching}
                  className="w-full sm:w-auto"
                >
                  {matching ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>{t('consumePage.matching')}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      <span>
                        {dishMode
                          ? t('consumePage.estimateIngredients')
                          : t('consumePage.matchWithAI')}
                      </span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Card>

          {matching && (
            <Card className="animate-fade-in mt-4 space-y-3 p-5" aria-live="polite">
              <div className="flex items-center gap-2 text-sm font-medium text-navy">
                <Loader2 size={16} className="animate-spin" />
                <span>{t('consumePage.matchingLoading')}</span>
              </div>
              {[0, 1].map((line) => (
                <div key={line} className="flex items-center gap-3">
                  <div className="skeleton h-10 w-10 shrink-0 rounded-[12px]" />
                  <div className="flex-1 space-y-2">
                    <div
                      className="skeleton h-3 rounded-full"
                      style={{ width: line === 0 ? '52%' : '38%' }}
                    />
                    <div
                      className="skeleton h-3 rounded-full"
                      style={{ width: line === 0 ? '32%' : '24%' }}
                    />
                  </div>
                </div>
              ))}
            </Card>
          )}
        </>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-navy">
                {rows.length === 0
                  ? t('consumePage.nothingToReview')
                  : t(
                      rows.length === 1
                        ? 'consumePage.reviewOne'
                        : 'consumePage.reviewMany',
                      { count: rows.length },
                    )}
              </h2>
              {submittedText && (
                <p className="mt-1 break-words text-sm text-muted">
                  {t('consumePage.youSaid', { text: submittedText })}
                </p>
              )}
            </div>
            <Button
              size="sm"
              variant="secondary"
              data-sound="close"
              disabled={confirming}
              onClick={handleCancelReview}
            >
              <PencilLine size={14} />
              <span>{t('consumePage.editText')}</span>
            </Button>
          </div>

          {undoneNotice && (
            <div
              role="status"
              className="animate-fade-in flex items-start gap-2 rounded-[12px] border border-primary-border bg-primary-soft px-4 py-3 text-xs font-medium text-primary-soft-ink"
            >
              <RotateCcw size={15} className="mt-0.5 shrink-0" />
              <span>{undoneNotice}</span>
            </div>
          )}

          {rows.length === 0 ? (
            <Card className="animate-fade-in p-5 text-center sm:p-8">
              <p className="text-sm font-medium text-ink">
                {t('consumePage.nothingMatchedTitle')}
              </p>
              <p className="mx-auto mt-1 max-w-sm text-xs text-muted">
                {t('consumePage.nothingMatchedHint')}
              </p>
              <Button
                size="sm"
                variant="secondary"
                className="mt-3"
                data-sound="close"
                onClick={handleCancelReview}
              >
                <PencilLine size={14} />
                <span>{t('consumePage.editText')}</span>
              </Button>
            </Card>
          ) : (
            <>
              {activeRows.length > 0 && (
                <div className="space-y-3">
                  {notFoundRows.length > 0 && (
                    <div>
                      <h3 className="font-display text-base font-semibold tracking-[-0.01em] text-navy">
                        {dishMode
                          ? t('consumePage.ingredientsFromDish')
                          : t('consumePage.matchedToFridge')}
                      </h3>
                      <p className="text-xs text-muted">
                        {dishMode
                          ? t('consumePage.ingredientsCheckHint')
                          : t('consumePage.matchedCheckHint')}
                      </p>
                    </div>
                  )}
                  {activeRows.map((row) => (
                    <ConsumeReviewCard
                      key={row.entry.localId}
                      row={row}
                      pickerItems={pickerItems}
                      onPick={handlePick}
                      onAmount={handleAmount}
                      onUnitChange={handleUnitChange}
                      onSavePackageSize={handleSavePackageSize}
                      onRemove={handleRemove}
                      showFridgeCheck={outsideFridge}
                      onToggleIncluded={toggleIncluded}
                    />
                  ))}
                </div>
              )}

              {notFoundRows.length > 0 && (
                <div className="space-y-3">
                  <div>
                    <h3 className="font-display text-base font-semibold tracking-[-0.01em] text-navy">
                      {dishMode
                        ? t('consumePage.notInYourFridgeTitle')
                        : t('consumePage.notFoundInFridgeTitle')}
                    </h3>
                    <p className="text-xs text-muted">
                      {dishMode
                        ? t('consumePage.notInFridgeDishHint')
                        : t('consumePage.notFoundHint')}
                    </p>
                  </div>
                  {notFoundRows.map((row) => (
                    <div key={row.entry.localId} className="space-y-2">
                      <ConsumeReviewCard
                        row={row}
                        pickerItems={pickerItems}
                        onPick={handlePick}
                        onAmount={handleAmount}
                        onUnitChange={handleUnitChange}
                        onSavePackageSize={handleSavePackageSize}
                        onRemove={handleRemove}
                        showFridgeCheck={outsideFridge}
                        onToggleIncluded={toggleIncluded}
                      />
                      {!dishMode && (
                        <DishEstimateCard
                          spokenText={row.entry.spokenText}
                          onAddRows={handleAddDishRows}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {activeRows.length > 0 ? (
                <Card className="p-4 sm:p-5">
                  <div className="space-y-3">
                    {confirmError && (
                      <div
                        role="alert"
                        className="animate-fade-in flex items-start gap-2 rounded-[12px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs text-urgent-soft-ink"
                      >
                        <AlertCircle size={15} className="mt-0.5 shrink-0" />
                        <div>
                          <p className="font-semibold">
                            {t('consumePage.confirmErrorTitle')}
                          </p>
                          <p className="mt-0.5">{confirmError}</p>
                        </div>
                      </div>
                    )}

                    {pendingRows.length > 0 && (
                      <p className="flex items-start gap-2 text-xs font-medium text-soon-soft-ink">
                        <AlertCircle size={14} className="mt-0.5 shrink-0" />
                        <span>
                          {pendingRows.length === 1
                            ? t('consumePage.answerOrRemoveOne')
                            : t('consumePage.answerOrRemoveMany', {
                                count: pendingRows.length,
                              })}
                        </span>
                      </p>
                    )}

                    {excludedRows.length > 0 && (
                      <p className="flex items-start gap-2 text-xs text-muted">
                        <Info size={14} className="mt-0.5 shrink-0" />
                        <span>
                          {excludedRows.length === 1
                            ? t('consumePage.excludedOne', {
                                count: excludedRows.length,
                              })
                            : t('consumePage.excludedMany', {
                                count: excludedRows.length,
                              })}
                        </span>
                      </p>
                    )}

                    {readyRows.length === 0 && pendingRows.length === 0 && (
                      <p className="text-xs text-muted">
                        {t('consumePage.nothingToUpdateYet')}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-muted">
                        {readyRows.length > 0
                          ? removedItemIds.size > 0
                            ? t(
                                readyItemIds.size === 1
                                  ? 'consumePage.confirmingWillUpdateAndRemoveOne'
                                  : 'consumePage.confirmingWillUpdateAndRemoveMany',
                                {
                                  count: readyItemIds.size,
                                  removed: removedItemIds.size,
                                },
                              )
                            : t(
                                readyItemIds.size === 1
                                  ? 'consumePage.confirmingWillUpdateOne'
                                  : 'consumePage.confirmingWillUpdateMany',
                                { count: readyItemIds.size },
                              )
                          : t('consumePage.nothingSavedUntilConfirm')}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="secondary"
                          disabled={confirming}
                          onClick={handleCancelReview}
                        >
                          {t('consumePage.cancel')}
                        </Button>
                        <Button
                          variant="primary"
                          data-sound="none"
                          disabled={!canConfirm}
                          onClick={() => void handleConfirm()}
                        >
                          {confirming ? (
                            <>
                              <Loader2 size={16} className="animate-spin" />
                              <span>{t('consumePage.confirming')}</span>
                            </>
                          ) : (
                            <>
                              <Check size={16} />
                              <span>
                                {readyRows.length > 0
                                  ? t(
                                      readyItemIds.size === 1
                                        ? 'consumePage.confirmOne'
                                        : 'consumePage.confirmMany',
                                      { count: readyItemIds.size },
                                    )
                                  : t('consumePage.confirm')}
                              </span>
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              ) : (
                <Card className="p-4 text-center text-xs text-muted">
                  {t('consumePage.pickItemOrEdit')}
                </Card>
              )}
            </>
          )}
        </div>
      )}

      {showHowTo && <ConsumeHowToTour onClose={closeHowTo} />}
    </div>
  )
}
