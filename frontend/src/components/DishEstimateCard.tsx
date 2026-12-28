import { useRef, useState } from 'react'
import { AlertCircle, ChefHat, Loader2, Plus, Sparkles } from 'lucide-react'
import { aiErrorCopy, calculateConsume, estimateDish } from '../api/client'
import type {
  ConsumeDishEstimateResponse,
  ConsumeDishIngredientRow,
} from '../api/types'
import { Button, Card } from './ui'
import { useSoundEffects } from '../context/useSoundEffects'
import { useTranslation } from 'react-i18next'

export interface DishAddRow {
  itemId: string
  amount: number
  unit: string
  name: string
  displayAmount: string | null
}

interface Props {
  spokenText: string
  onAddRows: (rows: DishAddRow[]) => void
}

type Origin = 'fridge' | 'elsewhere'

interface EditableRow extends ConsumeDishIngredientRow {
  _key: string
  qtyInput: string
  unitInput: string
  convertedAmount: number | null
  included: boolean
}

function toEditableRow(row: ConsumeDishIngredientRow, index: number): EditableRow {
  return {
    ...row,
    _key: `dish-${index}`,
    qtyInput: row.requested_quantity !== null ? String(row.requested_quantity) : '',
    unitInput: row.requested_unit ?? row.matched_item_unit ?? '',
    convertedAmount: row.amount_consumed,
    included: Boolean(row.matched_item_id) && row.availability_status !== 'missing',
  }
}

export default function DishEstimateCard({ spokenText, onAddRows }: Props) {
  const { t } = useTranslation()
  const { playSound } = useSoundEffects()
  const [origin, setOrigin] = useState<Origin | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [estimate, setEstimate] = useState<ConsumeDishEstimateResponse | null>(null)
  const [rows, setRows] = useState<EditableRow[]>([])
  const estimateInFlightRef = useRef(false)
  const estimateCacheRef = useRef<{ text: string; result: ConsumeDishEstimateResponse } | null>(
    null,
  )

  const handleEstimate = async () => {
    if (estimateInFlightRef.current) return

    // Reuse a computed result for the same dish when it is still displayed, so
    // a re-trigger never re-calls the AI. (The button hides once shown; the
    // ref guard is what actually blocks synchronous double-clicks.)
    const cached = estimateCacheRef.current
    if (cached && cached.text === spokenText && estimate !== null) return

    estimateInFlightRef.current = true
    setLoading(true)
    setError(null)
    try {
      const result = await estimateDish(spokenText, origin ?? undefined)
      estimateCacheRef.current = { text: spokenText, result }
      setEstimate(result)
      setRows(result.ingredients.map(toEditableRow))
      playSound('scanDone')
    } catch (err) {
      setError(aiErrorCopy(err).message)
      playSound('error')
    } finally {
      estimateInFlightRef.current = false
      setLoading(false)
    }
  }

  const recalcRow = async (row: EditableRow) => {
    if (!row.matched_item_id) return
    const parsed = Number(row.qtyInput)
    if (!Number.isFinite(parsed) || parsed <= 0 || !row.unitInput.trim()) return
    try {
      const res = await calculateConsume({
        item_id: row.matched_item_id,
        requested_quantity: parsed,
        requested_unit: row.unitInput.trim(),
      })
      setRows((prev) =>
        prev
          ? prev.map((candidate) =>
              candidate._key === row._key
                ? {
                    ...candidate,
                    convertedAmount: res.status === 'ready' ? res.amount_consumed : null,
                    status_message: res.message ?? null,
                    availability_status:
                      res.status === 'ready' ? 'enough' : 'needs_clarification',
                  }
                : candidate,
            )
          : prev,
      )
    } catch {
      // Keep the last successful conversion on transient failures.
    }
  }

  const updateRow = (key: string, patch: Partial<EditableRow>, recalc = false) => {
    setRows((prev) => {
      if (!prev) return prev
      const target = prev.find((row) => row._key === key)
      if (target && recalc) void recalcRow({ ...target, ...patch })
      return prev.map((row) => (row._key === key ? { ...row, ...patch } : row))
    })
  }

  const addableRows = rows.filter(
    (row) =>
      row.included &&
      row.matched_item_id &&
      row.convertedAmount !== null &&
      row.convertedAmount > 0,
  )

  const handleAdd = () => {
    if (addableRows.length === 0) return
    onAddRows(
      addableRows.map((row) => ({
        itemId: row.matched_item_id as string,
        amount: row.convertedAmount as number,
        unit: row.unitInput.trim() || (row.requested_unit ?? ''),
        name: row.name,
        displayAmount: row.status_message,
      })),
    )
    setEstimate(null)
    setRows([])
    setOrigin(null)
    estimateCacheRef.current = null
    playSound('editSave')
  }

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-navy">
            <ChefHat size={14} />
            {t('dishEstimate.ateADish')}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">
            {t('dishEstimate.estimateHint', { name: spokenText })}
          </p>
        </div>
        {!estimate && (
          <Button
            size="sm"
            variant="secondary"
            data-sound="scan"
            disabled={loading || !origin}
            onClick={() => void handleEstimate()}
          >
            {loading ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>{t('dishEstimate.estimating')}</span>
              </>
            ) : (
              <>
                <Sparkles size={14} />
                <span>{t('dishEstimate.estimateIngredients')}</span>
              </>
            )}
          </Button>
        )}
      </div>

      {estimate ? (
        <div className="space-y-3">
          <p className="rounded-[10px] border border-primary-border bg-primary-soft px-3 py-2 text-[11px] font-medium text-primary-soft-ink">
            {estimate.reply}
          </p>

          <ul className="space-y-2">
            {rows.map((row) => (
              <li
                key={row._key}
                className="flex flex-wrap items-center gap-2 rounded-[10px] border border-line bg-bg/50 px-3 py-2"
              >
                <input
                  type="checkbox"
                  aria-label={t('dishEstimate.includeAria', { name: row.name })}
                  checked={row.included}
                  disabled={!row.matched_item_id}
                  onChange={(e) => updateRow(row._key, { included: e.target.checked })}
                  className="h-4 w-4 cursor-pointer disabled:opacity-40"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-ink">
                    {row.name}
                    {row.optional ? t('dishEstimate.optionalSuffix') : ''}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {row.matched_item_name
                      ? row.status_message
                        ? t('dishEstimate.fridgeMatchedWithStatus', {
                            name: row.matched_item_name,
                            status: row.status_message,
                          })
                        : t('dishEstimate.fridgeMatched', {
                            name: row.matched_item_name,
                          })
                      : row.status_message || t('dishEstimate.notInYourFridge')}
                  </p>
                </div>
                {row.matched_item_id && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <input
                      type="number"
                      min={0.001}
                      step="any"
                      aria-label={t('dishEstimate.amountAria', { name: row.name })}
                      className="w-20 rounded-[8px] border border-line bg-surface px-2 py-1 text-xs text-ink"
                      value={row.qtyInput}
                      onChange={(e) =>
                        updateRow(row._key, { qtyInput: e.target.value }, true)
                      }
                    />
                    <input
                      type="text"
                      aria-label={t('dishEstimate.unitAria', { name: row.name })}
                      className="w-20 rounded-[8px] border border-line bg-surface px-2 py-1 text-xs text-ink"
                      value={row.unitInput}
                      onChange={(e) =>
                        updateRow(row._key, { unitInput: e.target.value }, true)
                      }
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <p className="text-[11px] text-muted">
              {addableRows.length > 0
                ? t(
                    addableRows.length === 1
                      ? 'dishEstimate.addableOne'
                      : 'dishEstimate.addableMany',
                    { count: addableRows.length },
                  )
                : t('dishEstimate.addableNone')}
            </p>
            <Button
              size="sm"
              variant="primary"
              data-sound="none"
              disabled={addableRows.length === 0}
              onClick={handleAdd}
            >
              <Plus size={14} />
              <span>{t('dishEstimate.addToReview')}</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-[11px] font-medium text-muted">
            {t('dishEstimate.originQuestion')}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'fridge', labelKey: 'dishEstimate.originFridge' },
                { id: 'elsewhere', labelKey: 'dishEstimate.originElsewhere' },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={origin === option.id}
                onClick={() => setOrigin(option.id)}
                className={[
                  'rounded-full border px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                  origin === option.id
                    ? 'border-primary bg-primary text-primary-ink'
                    : 'border-line bg-surface text-ink hover:bg-surface-hover',
                ].join(' ')}
              >
                {t(option.labelKey)}
              </button>
            ))}
          </div>
          {origin === 'elsewhere' && (
            <p className="text-[11px] text-muted">
              {t('dishEstimate.elsewhereNote')}
            </p>
          )}
          {error && (
            <p className="flex items-start gap-1.5 rounded-[10px] border border-urgent-border bg-urgent-soft px-3 py-2 text-[11px] font-medium text-urgent-soft-ink">
              <AlertCircle size={13} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </p>
          )}
          {!origin && (
            <p className="text-[11px] text-muted">
              {t('dishEstimate.pickOption')}
            </p>
          )}
        </div>
      )}
    </Card>
  )
}
