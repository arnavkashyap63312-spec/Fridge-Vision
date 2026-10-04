import { useState } from 'react'
import ItemForm from '../components/ItemForm'
import { useInventory } from '../hooks/useInventory'

interface Props {
  onViewInventory: () => void
}

export default function AddItemPage({ onViewInventory }: Props) {
  const { add } = useInventory()
  const [successItem, setSuccessItem] = useState<string | null>(null)

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-colors dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3 dark:border-gray-800">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Add Item</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Manually add a food item with category, quantity, and expiration date.
            </p>
          </div>
          <button
            type="button"
            onClick={onViewInventory}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline dark:text-emerald-400 dark:hover:text-emerald-300"
          >
            ← Back to Inventory
          </button>
        </div>

        {successItem && (
          <div className="mb-4 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
            <span>
              ✓ Successfully added <strong>{successItem}</strong> to your fridge!
            </span>
            <button
              type="button"
              onClick={onViewInventory}
              className="ml-2 font-bold text-emerald-700 hover:text-emerald-900 underline dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              View in inventory →
            </button>
          </div>
        )}

        <ItemForm
          submitLabel="Add to Fridge"
          onSubmit={async (payload) => {
            await add(payload)
            setSuccessItem(payload.item_name)
          }}
        />
      </section>
    </div>
  )
}
