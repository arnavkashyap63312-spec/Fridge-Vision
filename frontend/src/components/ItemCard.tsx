import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Pencil, X } from 'lucide-react'
import type { FridgeItem, FridgeItemPayload } from '../api/types'
import ItemForm from './ItemForm'
import ConsumeForm from './ConsumeForm'
import FoodIcon from './FoodIcon'
import {
  EXPIRATION_BUCKETS,
  formatCompactFreshness,
  formatExpirationBadge,
} from '../utils/expiration'
import { formatDate, formatInventoryDisplay } from '../utils/format'
import { getStorageLocationLabel } from '../utils/storage'
import { Badge, Button } from './ui'

interface Props {
  item: FridgeItem
  variant?: 'tile' | 'strip'
  onUpdate: (id: string, payload: FridgeItemPayload) => Promise<void>
  onConsume: (id: string, amount?: number) => Promise<void>
}

export default function ItemCard({
  item,
  variant = 'tile',
  onUpdate,
  onConsume,
}: Props) {
  const actionsDialog = useRef<HTMLDialogElement>(null)
  const editDialog = useRef<HTMLDialogElement>(null)
  const consumeDialog = useRef<HTMLDialogElement>(null)
  const { t } = useTranslation()

  const badge = formatExpirationBadge(item.expiration_date)
  const bucketMeta = EXPIRATION_BUCKETS[badge.bucket]
  const compactLabel = formatCompactFreshness(item.expiration_date)
  const displayQty = formatInventoryDisplay(
    item.quantity,
    item.unit,
    item.package_size_quantity,
    item.package_size_unit,
  )
  const qtyText = displayQty.secondary
    ? `${displayQty.primary} · ${displayQty.secondary}`
    : displayQty.primary
  const isStrip = variant === 'strip'

  const freshnessTag = (
    <span
      className={[
        'inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-1 text-[11px] font-medium leading-none',
        bucketMeta.badgeClass,
      ].join(' ')}
      title={badge.label}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${bucketMeta.dotClass}`}
        aria-hidden="true"
      />
      <span>{compactLabel}</span>
    </span>
  )

  const estimatedTag = item.expiration_is_estimated && badge.fullDate ? (
    <span className="inline-flex w-fit items-center whitespace-nowrap rounded-full border border-primary-border bg-primary-soft px-2 py-1 text-[11px] font-medium leading-none text-primary-soft-ink">
      {t('itemCard.estimated')}
    </span>
  ) : null

  const freshnessTags = (
    <>
      {freshnessTag}
      {estimatedTag}
    </>
  )

  return (
    <li
      data-layout-key={`${item.id}:${variant}`}
      className={isStrip ? 'w-[220px] shrink-0' : 'min-w-0'}
    >
      <button
        type="button"
        onClick={() => actionsDialog.current?.showModal()}
        aria-haspopup="dialog"
        aria-label={t('itemCard.ariaLabel', {
          name: item.item_name,
          quantity: qtyText,
          expiry: badge.label,
        })}
        className={[
          'group flex w-full cursor-pointer flex-col rounded-[16px] border border-line bg-surface text-left shadow-[var(--shadow-card)] transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[var(--shadow-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/35 focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
          isStrip ? 'gap-2.5 p-3' : 'h-full min-h-[144px] gap-3 p-3.5',
        ].join(' ')}
      >
        {isStrip ? (
          <>
            <div className="flex w-full items-center gap-2.5">
              <FoodIcon
                itemName={item.item_name}
                category={item.category}
                iconKey={item.icon_key}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">
                  {item.item_name}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted">{qtyText}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">{freshnessTags}</div>
          </>
        ) : (
          <>
            <FoodIcon
              itemName={item.item_name}
              category={item.category}
              iconKey={item.icon_key}
              size="xl"
            />
            <div className="mt-auto w-full min-w-0">
              <p className="truncate text-[15px] font-medium leading-snug text-ink">
                {item.item_name}
              </p>
              <p className="mt-0.5 truncate text-xs text-muted">{qtyText}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {freshnessTags}
              </div>
            </div>
          </>
        )}
      </button>

      {/* Tile actions */}
      <dialog
        ref={actionsDialog}
        aria-labelledby={`item-actions-title-${item.id}`}
        onClick={(e) => e.target === actionsDialog.current && actionsDialog.current.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-[380px] p-0 overflow-hidden"
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <FoodIcon
                itemName={item.item_name}
                category={item.category}
                iconKey={item.icon_key}
                size="lg"
              />
              <div className="min-w-0">
                <h2
                  id={`item-actions-title-${item.id}`}
                  className="truncate font-display text-xl font-semibold leading-tight text-navy"
                >
                  {item.item_name}
                </h2>
                <p className="mt-0.5 text-sm text-muted">{qtyText}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => actionsDialog.current?.close()}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-muted hover:bg-surface-subtle hover:text-ink cursor-pointer"
              aria-label={t('itemCard.closeActions', { name: item.item_name })}
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <Badge
              className={bucketMeta.badgeClass}
              aria-label={t('itemCard.badgeAria', {
                label: badge.label,
                estimated: item.expiration_is_estimated
                  ? t('itemCard.estimatedAriaSuffix')
                  : '',
              })}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${bucketMeta.dotClass}`}
                aria-hidden="true"
              />
              <span>{badge.label}</span>
            </Badge>
            {estimatedTag}
            {badge.fullDate && (
              <span className="text-xs text-muted">
                {badge.fullDate}
                {item.expiration_is_estimated
                  ? ` · ${t('itemCard.estimatedFrom')}`
                  : ''}
              </span>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted">
            <span>
              {getStorageLocationLabel(item.storage_location) ||
                t('itemCard.storageFallback')}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {item.added_date
                ? t('itemCard.addedOn', { date: formatDate(item.added_date) })
                : t('itemCard.addedDateNotSet')}
            </span>
            {item.is_opened && (
              <>
                <span aria-hidden="true">·</span>
                <span>{t('itemCard.opened')}</span>
              </>
            )}
          </div>

          {item.storage_note && (
            <p className="mt-2 text-[11px] leading-snug text-muted">{item.storage_note}</p>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <Button
              variant="secondary"
              data-sound="open"
              onClick={() => {
                actionsDialog.current?.close()
                editDialog.current?.showModal()
              }}
            >
              <Pencil size={15} strokeWidth={1.8} />
              <span>{t('common.edit')}</span>
            </Button>
            <Button
              variant="forest"
              data-sound="open"
              onClick={() => {
                actionsDialog.current?.close()
                consumeDialog.current?.showModal()
              }}
            >
              <Check size={15} strokeWidth={2} />
              <span>{t('itemCard.consume')}</span>
            </Button>
          </div>
        </div>
      </dialog>

      {/* Edit dialog */}
      <dialog
        ref={editDialog}
        onClick={(e) => e.target === editDialog.current && editDialog.current.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-md p-0 overflow-hidden"
      >
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold leading-tight text-navy">
                {t('itemCard.editItem')}
              </h2>
              <p className="mt-0.5 text-sm text-muted">{item.item_name}</p>
            </div>
            <button
              type="button"
              onClick={() => editDialog.current?.close()}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-muted hover:bg-surface-subtle hover:text-ink cursor-pointer"
              aria-label={t('itemCard.closeEditDialog')}
            >
              <X size={18} />
            </button>
          </div>
          <ItemForm
            key={`${item.id}-${item.updated_at}`}
            initial={item}
            submitLabel={t('common.saveChanges')}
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
