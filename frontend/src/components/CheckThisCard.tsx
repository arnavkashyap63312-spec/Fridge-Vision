import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertCircle, X } from 'lucide-react'
import type { FridgeItem, FridgeItemPayload, SpoilageAction } from '../api/types'
import FoodIcon from './FoodIcon'
import ItemForm from './ItemForm'
import { Badge, Button, Card } from './ui'

interface Props {
  item: FridgeItem
  busyAction?: SpoilageAction | null
  onAction: (item: FridgeItem, action: SpoilageAction) => Promise<void>
  onUpdate: (id: string, payload: FridgeItemPayload) => Promise<void>
}

function riskLabelText(label: string | null, fallback: string): string {
  if (!label) return fallback
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export default function CheckThisCard({
  item,
  busyAction = null,
  onAction,
  onUpdate,
}: Props) {
  const editDialog = useRef<HTMLDialogElement>(null)
  const [editError, setEditError] = useState<string | null>(null)
  const { t } = useTranslation()

  const busy = busyAction !== null
  const riskLabel = riskLabelText(
    item.risk_label,
    t('checkThis.defaultRiskLabel'),
  )

  const handleAction = async (action: SpoilageAction) => {
    await onAction(item, action)
  }

  return (
    <>
      <Card className="animate-fade-in overflow-hidden border-urgent-border bg-urgent-soft/35 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-urgent-border bg-urgent-soft text-urgent-soft-ink">
            <AlertCircle size={20} strokeWidth={2} />
          </span>
          <FoodIcon
            itemName={item.item_name}
            category={item.category}
            iconKey={item.icon_key}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-urgent-soft-ink">
                {t('checkThis.label')}
              </p>
              {item.is_high_risk && (
                <Badge className="border-urgent-border bg-urgent-soft text-urgent-soft-ink">
                  {t('checkThis.highRiskBadge', { label: riskLabel })}
                </Badge>
              )}
            </div>
            <h3 className="mt-1 font-display text-xl font-semibold leading-tight text-navy">
              {item.item_name}
            </h3>
            <p className="mt-1 text-xs text-muted">
              {t('checkThis.recordedExpiration')}{' '}
              <span className="font-medium text-ink">
                {item.expiration_date ?? t('checkThis.noDate')}
              </span>
              {item.expiration_is_estimated
                ? ` · ${t('checkThis.estimatedSuffix')}`
                : ''}
            </p>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink">
          {item.check_reason || t('checkThis.defaultCheckReason')}
        </p>

        {item.is_high_risk && (
          <div className="mt-3 rounded-[12px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs font-medium leading-relaxed text-urgent-soft-ink">
            {t('checkThis.highRiskNote', { label: riskLabel.toLowerCase() })}
          </div>
        )}

        <div className="mt-3 rounded-[12px] border border-line bg-surface/85 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
          {t('checkThis.safetyNote')}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button
            variant="danger"
            size="sm"
            data-sound="none"
            disabled={busy}
            onClick={() => handleAction('throw_out')}
          >
            {busyAction === 'throw_out' ? t('checkThis.marking') : t('checkThis.throwOut')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            data-sound="none"
            disabled={busy}
            onClick={() => handleAction('already_used')}
          >
            {busyAction === 'already_used' ? t('checkThis.saving') : t('checkThis.alreadyUsed')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            data-sound="open"
            disabled={busy}
            onClick={() => {
              setEditError(null)
              editDialog.current?.showModal()
            }}
          >
            {t('checkThis.dateOrDetailsWrong')}
          </Button>
          {!item.is_high_risk && (
            <Button
              variant="forest"
              size="sm"
              data-sound="none"
              disabled={busy}
              onClick={() => handleAction('keep_for_now')}
            >
              {busyAction === 'keep_for_now' ? t('checkThis.keeping') : t('checkThis.keepForNow')}
            </Button>
          )}
        </div>
      </Card>

      <dialog
        ref={editDialog}
        onClick={(e) => e.target === editDialog.current && editDialog.current.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-md p-0 overflow-hidden"
      >
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold leading-tight text-navy">
                {t('checkThis.fixDateTitle')}
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                {t('checkThis.fixDateDesc')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => editDialog.current?.close()}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-muted hover:bg-surface-subtle hover:text-ink cursor-pointer"
              aria-label={t('checkThis.closeEditDialog')}
            >
              <X size={18} />
            </button>
          </div>
          {editError && (
            <p className="mb-3 rounded-[12px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs font-medium text-urgent-soft-ink">
              {editError}
            </p>
          )}
          <ItemForm
            key={`check-edit-${item.id}-${item.updated_at}`}
            initial={item}
            submitLabel={t('common.saveChanges')}
            onCancel={() => editDialog.current?.close()}
            onSubmit={async (payload) => {
              try {
                await onUpdate(item.id, payload)
                editDialog.current?.close()
              } catch (err) {
                setEditError((err as Error).message || t('checkThis.saveErrorFallback'))
                throw err
              }
            }}
          />
        </div>
      </dialog>
    </>
  )
}
