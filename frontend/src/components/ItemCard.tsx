import { useRef } from 'react'
import { Check, Pencil, X } from 'lucide-react'
import type { FridgeItem, FridgeItemPayload } from '../api/types'
import ItemForm from './ItemForm'
import ConsumeForm from './ConsumeForm'
import FoodIcon from './FoodIcon'
import { EXPIRATION_BUCKETS, formatExpirationBadge } from '../utils/expiration'
import { formatQuantityUnit } from '../utils/format'
import { Badge, Button } from './ui'

interface Props {
  item: FridgeItem
  onUpdate: (id: string, payload: FridgeItemPayload) => Promise<void>
  onConsume: (id: string, amount?: number) => Promise<void>
}

export default function ItemCard({ item, onUpdate, onConsume }: Props) {
  const editDialog = useRef<HTMLDialogElement>(null)
  const consumeDialog = useRef<HTMLDialogElement>(null)

  const badge = formatExpirationBadge(item.expiration_date)
  const bucketMeta = EXPIRATION_BUCKETS[badge.bucket]

  const qtyText = formatQuantityUnit(item.quantity, item.unit)

  return (
    <li className="group flex flex-col gap-2.5 px-4 py-3 transition-colors hover:bg-surface-hover sm:flex-row sm:items-center sm:gap-3">
      {/* Icon + name + quantity */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <FoodIcon
          itemName={item.item_name}
          category={item.category}
          iconKey={item.icon_key}
          size="md"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <p className="text-sm font-medium text-ink sm:truncate sm:text-[15px]">
              {item.item_name}
            </p>
            <span className="text-xs text-muted whitespace-nowrap">
              {qtyText}
            </span>
          </div>
          {badge.fullDate && (
            <p className="text-[11px] text-muted whitespace-nowrap">
              {badge.fullDate}
              {item.expiration_is_estimated ? ' · estimated' : ''}
            </p>
          )}
        </div>
      </div>

      {/* Expiry badge + Edit & Consume actions */}
      <div className="flex items-center justify-between gap-2 pl-[52px] sm:shrink-0 sm:justify-end sm:pl-0">
        <Badge
          className={bucketMeta.badgeClass}
          aria-label={`${badge.label}${item.expiration_is_estimated ? ' (estimated)' : ''}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${bucketMeta.dotClass}`} aria-hidden="true" />
          <span>{badge.label}</span>
          {badge.fullDate && item.expiration_is_estimated && (
            <span className="opacity-75 font-normal">· est.</span>
          )}
        </Badge>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => editDialog.current?.showModal()}
            aria-label={`Edit ${item.item_name}`}
            className="px-2.5"
          >
            <Pencil size={14} strokeWidth={1.75} />
            <span>Edit</span>
          </Button>
          <Button
            size="sm"
            variant="forest"
            onClick={() => consumeDialog.current?.showModal()}
            aria-label={`Consume ${item.item_name}`}
            className="px-2.5"
          >
            <Check size={14} strokeWidth={2} />
            <span>Consume</span>
          </Button>
        </div>
      </div>

      {/* Edit dialog */}
      <dialog
        ref={editDialog}
        onClick={(e) => e.target === editDialog.current && editDialog.current.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-md p-0 overflow-hidden"
      >
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-navy">Edit Item</h2>
              <p className="text-xs text-muted">{item.item_name}</p>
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
          <ItemForm
            key={`${item.id}-${item.updated_at}`}
            initial={item}
            submitLabel="Save Changes"
            onCancel={() => editDialog.current?.close()}
            onSubmit={async (p) => {
              await onUpdate(item.id, p)
              editDialog.current?.close()
            }}
          />
        </div>
      </dialog>

      {/* Consume dialog */}
      <dialog
        ref={consumeDialog}
        onClick={(e) => e.target === consumeDialog.current && consumeDialog.current.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-md p-0 overflow-hidden"
      >
        <div className="p-5 sm:p-6">
          <ConsumeForm
            key={`${item.id}-${item.quantity}`}
            item={item}
            onCancel={() => consumeDialog.current?.close()}
            onSubmit={async (amount) => {
              await onConsume(item.id, amount)
              consumeDialog.current?.close()
            }}
          />
        </div>
      </dialog>
    </li>
  )
}
