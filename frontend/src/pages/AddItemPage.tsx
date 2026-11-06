import { useState } from 'react'
import ItemForm from '../components/ItemForm'
import Mascot from '../components/Mascot'
import Confetti from '../components/Confetti'
import { useInventory } from '../hooks/useInventory'

interface Props {
  onViewInventory: () => void
}

export default function AddItemPage({ onViewInventory }: Props) {
  const { add } = useInventory()
  const [successItem, setSuccessItem] = useState<string | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)

  return (
    <div className="space-y-5">
      <Confetti trigger={showConfetti} onComplete={() => setShowConfetti(false)} />

      <section className="animate-duo-slide-up rounded-3xl border border-gray-200/90 bg-white p-6 shadow-xs dark:border-white/8 dark:bg-[#1e2330]">
        <div className="mb-5 flex items-center justify-between border-b border-gray-100 pb-4 dark:border-white/6">
          <div className="flex items-center gap-3">
            <Mascot size="sm" mood="happy" speech="Fresh!" />
            <div>
              <h2 className="text-base font-black text-gray-900 dark:text-gray-100">Add Item</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Log a food item with quantity and expiration details.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onViewInventory}
            className="duo-btn-neutral px-3 py-1.5 text-xs cursor-pointer"
          >
            ← Inventory
          </button>
        </div>

        {successItem && (
          <div className="animate-tada mb-5 flex items-center justify-between rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4 text-xs font-black text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-200 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="text-xl">✨</span>
              <span>
                Added <strong>{successItem}</strong> to your fridge!
              </span>
            </div>
            <button
              type="button"
              onClick={onViewInventory}
              className="duo-btn-emerald px-3 py-1 text-xs cursor-pointer"
            >
              View →
            </button>
          </div>
        )}

        <ItemForm
          submitLabel="Add to Fridge"
          onSubmit={async (payload) => {
            await add(payload)
            setSuccessItem(payload.item_name)
            setShowConfetti(true)
          }}
        />
      </section>
    </div>
  )
}
