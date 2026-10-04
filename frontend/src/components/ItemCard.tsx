import { useRef } from 'react'
import type { FridgeItem, FridgeItemPayload } from '../api/types'
import ItemForm from './ItemForm'
import ConsumeForm from './ConsumeForm'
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

  let cardStyle = 'border-gray-200 bg-white hover:border-gray-300'
  let badgeStyle = 'bg-gray-100 text-gray-700 border-gray-200'
  let consumeBtnStyle = 'bg-gray-800 text-white hover:bg-gray-900'
  let editBtnStyle = 'border-gray-300 text-gray-700 hover:bg-gray-50'

  if (category === 'red') {
    cardStyle = 'border-red-300 bg-red-50/70 hover:border-red-400 shadow-xs'
    badgeStyle = 'bg-red-100 text-red-900 border-red-300'
    consumeBtnStyle = 'bg-red-700 text-white hover:bg-red-800'
    editBtnStyle = 'border-red-300 text-red-900 bg-white hover:bg-red-50'
  } else if (category === 'yellow') {
    cardStyle = 'border-amber-300 bg-amber-50/70 hover:border-amber-400 shadow-xs'
    badgeStyle = 'bg-amber-100 text-amber-950 border-amber-300'
    consumeBtnStyle = 'bg-amber-700 text-white hover:bg-amber-800'
    editBtnStyle = 'border-amber-300 text-amber-950 bg-white hover:bg-amber-50'
  } else if (category === 'green') {
    cardStyle = 'border-emerald-300 bg-emerald-50/70 hover:border-emerald-400 shadow-xs'
    badgeStyle = 'bg-emerald-100 text-emerald-950 border-emerald-300'
    consumeBtnStyle = 'bg-emerald-700 text-white hover:bg-emerald-800'
    editBtnStyle = 'border-emerald-300 text-emerald-950 bg-white hover:bg-emerald-50'
  }

  // Extra ring when specifically filtered
  const ringStyle = activeCategory ? 'ring-2 ring-offset-1 ' + (
    activeCategory === 'red' ? 'ring-red-400' : activeCategory === 'yellow' ? 'ring-amber-400' : 'ring-emerald-400'
  ) : ''

  return (
    <li className={`flex items-center justify-between gap-3 rounded-lg border p-4 shadow-sm transition-all ${cardStyle} ${ringStyle}`}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-semibold text-gray-900">{item.item_name}</p>
          <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${badgeStyle}`}>
            {expiration.text}
          </span>
        </div>
        <p className="mt-1 text-sm text-gray-600">
          <span className="font-medium text-gray-800">{item.category}</span> · {item.quantity} {item.unit}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <button
          onClick={() => editDialog.current?.showModal()}
          className={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${editBtnStyle}`}
        >
          Edit
        </button>
        <button
          onClick={() => consumeDialog.current?.showModal()}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${consumeBtnStyle}`}
        >
          Consume
        </button>
      </div>

      <dialog
        ref={editDialog}
        onClick={(e) => e.target === editDialog.current && editDialog.current.close()}
        className="m-auto w-full max-w-md rounded-xl p-0 shadow-xl backdrop:bg-black/40"
      >
        <div className="p-5">
          <h2 className="mb-4 text-lg font-semibold">Edit {item.item_name}</h2>
          <ItemForm
            initial={item}
            submitLabel="Save"
            onCancel={() => editDialog.current?.close()}
            onSubmit={async (p) => {
              await onUpdate(item.id, p)
              editDialog.current?.close()
            }}
          />
        </div>
      </dialog>

      <dialog
        ref={consumeDialog}
        onClick={(e) => e.target === consumeDialog.current && consumeDialog.current.close()}
        className="m-auto w-full max-w-md rounded-xl p-0 shadow-xl backdrop:bg-black/40"
      >
        <div className="p-5">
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
