import { useRef, useState } from 'react'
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

function riskLabelText(label: string | null): string {
  if (!label) return 'High-risk perishable'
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

  const busy = busyAction !== null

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
                Check this
              </p>
              {item.is_high_risk && (
                <Badge className="border-urgent-border bg-urgent-soft text-urgent-soft-ink">
                  High risk · {riskLabelText(item.risk_label)}
                </Badge>
              )}
            </div>
            <h3 className="mt-1 font-display text-xl font-semibold leading-tight text-navy">
              {item.item_name}
            </h3>
            <p className="mt-1 text-xs text-muted">
              Recorded expiration date: <span className="font-medium text-ink">{item.expiration_date ?? 'No date'}</span>
              {item.expiration_is_estimated ? ' · Estimated from USDA FoodKeeper' : ''}
            </p>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink">
          {item.check_reason || 'This food is past its recorded expiration date and may have gone bad.'}
        </p>

        {item.is_high_risk && (
          <div className="mt-3 rounded-[12px] border border-urgent-border bg-urgent-soft px-3.5 py-2.5 text-xs font-medium leading-relaxed text-urgent-soft-ink">
            High-risk food ({riskLabelText(item.risk_label).toLowerCase()}): please throw this out.
            “Keep for now” isn’t offered for high-risk foods.
          </div>
        )}

        <div className="mt-3 rounded-[12px] border border-line bg-surface/85 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
          Looking at or smelling food cannot prove it is safe. When in doubt, throw it out.
          Do not taste food to check whether it is spoiled.
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button
            variant="danger"
            size="sm"
            data-sound="none"
            disabled={busy}
            onClick={() => handleAction('throw_out')}
          >
            {busyAction === 'throw_out' ? 'Marking…' : 'Throw out'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            data-sound="none"
            disabled={busy}
            onClick={() => handleAction('already_used')}
          >
            {busyAction === 'already_used' ? 'Saving…' : 'Already used it'}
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
            The date or details are wrong
          </Button>
          {!item.is_high_risk && (
            <Button
              variant="forest"
              size="sm"
              data-sound="none"
              disabled={busy}
              onClick={() => handleAction('keep_for_now')}
            >
              {busyAction === 'keep_for_now' ? 'Keeping…' : 'Keep for now'}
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
                Fix date or details
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                Update the printed date, bought date, storage spot, or opened state.
              </p>
            </div>
            <button
              type="button"
              onClick={() => editDialog.current?.close()}
              className="rounded-[10px] p-1.5 text-muted hover:bg-surface-subtle hover:text-ink cursor-pointer"
              aria-label="Close edit dialog"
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
            submitLabel="Save changes"
            onCancel={() => editDialog.current?.close()}
            onSubmit={async (payload) => {
              try {
                await onUpdate(item.id, payload)
                editDialog.current?.close()
              } catch (err) {
                setEditError((err as Error).message || 'Could not save changes.')
                throw err
              }
            }}
          />
        </div>
      </dialog>
    </>
  )
}
