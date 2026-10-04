import { useRef } from 'react'
import type { FridgeItem, FridgeItemPayload } from '../api/types'
import ItemForm from './ItemForm'
import ConsumeForm from './ConsumeForm'

interface Props {
  item: FridgeItem
  onUpdate: (id: string, payload: FridgeItemPayload) => Promise<void>
  onConsume: (id: string, amount?: number) => Promise<void>
}

export default function ItemCard({ item, onUpdate, onConsume }: Props) {
  const editDialog = useRef<HTMLDialogElement>(null)
  const consumeDialog = useRef<HTMLDialogElement>(null)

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
          onClick={() => editDialog.current?.showModal()}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
        >
          Edit
        </button>
        <button
          onClick={() => consumeDialog.current?.showModal()}
          className="rounded-md bg-gray-800 px-3 py-1.5 text-sm text-white hover:bg-gray-900"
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
