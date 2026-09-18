import { useRef } from 'react'
import type { FridgeItem, FridgeItemPayload } from '../api/types'
import ItemForm from './ItemForm'

interface Props {
  item: FridgeItem
  onUpdate: (id: string, payload: FridgeItemPayload) => Promise<void>
  onConsume: (id: string) => Promise<void>
}

export default function ItemCard({ item, onUpdate, onConsume }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

  return (
    <li className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="min-w-0">
        <p className="truncate font-medium text-gray-900">{item.item_name}</p>
        <p className="text-sm text-gray-500">
          {item.category} · {item.quantity} {item.unit}
          {item.expiration_date && <> · expires {item.expiration_date}</>}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <button
          onClick={() => dialog.current?.showModal()}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
        >
          Edit
        </button>
        <button
          onClick={() => onConsume(item.id)}
          className="rounded-md bg-gray-800 px-3 py-1.5 text-sm text-white hover:bg-gray-900"
        >
          Consume
        </button>
      </div>

      <dialog
        ref={dialog}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto w-full max-w-md rounded-xl p-0 shadow-xl backdrop:bg-black/40"
      >
        <div className="p-5">
          <h2 className="mb-4 text-lg font-semibold">Edit {item.item_name}</h2>
          <ItemForm
            initial={item}
            submitLabel="Save"
            onCancel={() => dialog.current?.close()}
            onSubmit={async (p) => {
              await onUpdate(item.id, p)
              dialog.current?.close()
            }}
          />
        </div>
      </dialog>
    </li>
  )
}
