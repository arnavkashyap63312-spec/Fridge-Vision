import { useRef } from 'react'
import type { FridgeItem, FridgeItemPayload } from '../api/types'
import ItemForm from './ItemForm'
import ConsumeForm from './ConsumeForm'
import { getCategoryIcon } from '../utils/categories'
import {
  type ExpirationCategory,
  getItemCategory,
  formatExpiration,
} from '../utils/expiration'

interface Props {
  item: FridgeItem
  onUpdate: (id: string, payload: FridgeItemPayload) => Promise<void>
  onConsume: (id: string, amount?: number) => Promise<void>
  activeCategory?: ExpirationCategory | null
}

export default function ItemCard({ item, onUpdate, onConsume, activeCategory }: Props) {
  const editDialog = useRef<HTMLDialogElement>(null)
  const consumeDialog = useRef<HTMLDialogElement>(null)

  const category = getItemCategory(item)
  const expiration = formatExpiration(item.expiration_date)

  /* ── Color variants per expiration urgency ──────────────────── */
  let cardBorder = 'border-gray-200/90 dark:border-white/8'
  let cardBg     = 'bg-white dark:bg-[#1e2330]'
  let badgeStyle = 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-white/8 dark:text-gray-300 dark:border-white/10'

  if (category === 'red') {
    cardBorder = 'border-red-300/80 dark:border-emerald-700/60'
    cardBg     = 'bg-red-50/70 dark:bg-emerald-950/40'
    badgeStyle = 'bg-red-100 text-red-900 border-red-300 dark:bg-emerald-900/80 dark:text-emerald-200 dark:border-emerald-700/60 urgent-throb'
  } else if (category === 'yellow') {
    cardBorder = 'border-amber-300/80 dark:border-sky-700/60'
    cardBg     = 'bg-amber-50/70 dark:bg-sky-950/40'
    badgeStyle = 'bg-amber-100 text-amber-950 border-amber-300 dark:bg-sky-900/80 dark:text-sky-200 dark:border-sky-700/60'
  } else if (category === 'green') {
    cardBorder = 'border-emerald-300/80 dark:border-purple-800/70'
    cardBg     = 'bg-emerald-50/70 dark:bg-purple-950/40'
    badgeStyle = 'bg-emerald-100 text-emerald-950 border-emerald-300 dark:bg-purple-900/80 dark:text-purple-200 dark:border-purple-800/60'
  }

  /* ── Filtered ring highlight ────────────────────────────────── */
  const ringStyle = activeCategory
    ? 'ring-2 ring-offset-2 ' +
      (activeCategory === 'red'
        ? 'ring-red-400 dark:ring-emerald-400'
        : activeCategory === 'yellow'
        ? 'ring-amber-400 dark:ring-sky-400'
        : 'ring-emerald-400 dark:ring-purple-400')
    : ''

  return (
    <li
      className={[
        'card-hover animate-duo-slide-up',
        'flex items-center justify-between gap-3.5 rounded-2xl border p-4 shadow-xs',
        cardBorder, cardBg, ringStyle,
      ].join(' ')}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {/* Playful Food Icon with hover wiggle */}
        <div className="hover-wiggle flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gray-100/80 text-2xl shadow-xs transition-transform dark:bg-white/6">
          {getCategoryIcon(item.category || '')}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-bold text-gray-900 dark:text-gray-100 text-sm sm:text-base">
              {item.item_name}
            </p>
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${badgeStyle}`}>
              {expiration.text}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            <span className="font-semibold text-gray-700 dark:text-gray-300">{item.category || 'Uncategorised'}</span>
            {' · '}
            <span className="font-medium">{item.quantity} {item.unit}</span>
          </p>
        </div>
      </div>

      {/* Tactile Duolingo 3D Push-Buttons */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          onClick={() => editDialog.current?.showModal()}
          className="duo-btn-neutral px-3 py-1.5 text-xs cursor-pointer"
        >
          Edit
        </button>
        <button
          onClick={() => consumeDialog.current?.showModal()}
          className="duo-btn-emerald px-3.5 py-1.5 text-xs cursor-pointer"
        >
          Consume
        </button>
      </div>

      {/* ── Edit dialog ────────────────────────────────────────── */}
      <dialog
        ref={editDialog}
        onClick={(e) => e.target === editDialog.current && editDialog.current.close()}
        className="m-auto w-full max-w-md rounded-3xl border border-gray-200/80 p-0 shadow-2xl backdrop:bg-black/60 bg-white dark:border-white/10 dark:bg-[#1e2330] text-gray-900 dark:text-gray-100 overflow-hidden"
      >
        <div className="p-6">
          <h2 className="mb-4 text-lg font-extrabold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <span>✏️ Edit {item.item_name}</span>
          </h2>
          <ItemForm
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

      {/* ── Consume dialog ─────────────────────────────────────── */}
      <dialog
        ref={consumeDialog}
        onClick={(e) => e.target === consumeDialog.current && consumeDialog.current.close()}
        className="m-auto w-full max-w-md rounded-3xl border border-gray-200/80 p-0 shadow-2xl backdrop:bg-black/60 bg-white dark:border-white/10 dark:bg-[#1e2330] text-gray-900 dark:text-gray-100 overflow-hidden"
      >
        <div className="p-6">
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
