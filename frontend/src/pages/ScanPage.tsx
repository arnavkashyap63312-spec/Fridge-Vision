import { useState } from 'react'
import ScanUpload from '../components/ScanUpload'
import Mascot from '../components/Mascot'
import Confetti from '../components/Confetti'
import type { FridgeItem } from '../api/types'

interface Props {
  onViewInventory: () => void
}

export default function ScanPage({ onViewInventory }: Props) {
  const [result, setResult] = useState<FridgeItem[] | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)

  const handleScanned = (items: FridgeItem[]) => {
    setResult(items)
    if (items.length > 0) {
      setShowConfetti(true)
    }
  }

  return (
    <div className="space-y-5">
      <Confetti trigger={showConfetti} onComplete={() => setShowConfetti(false)} />

      <section className="animate-duo-slide-up rounded-3xl border border-gray-200/90 bg-white p-6 shadow-xs dark:border-white/8 dark:bg-[#1e2330]">
        <div className="flex items-center gap-3 mb-4">
          <Mascot size="sm" mood="thinking" speech="Show me!" />
          <div>
            <h2 className="text-base font-black text-gray-900 dark:text-gray-100">
              Scan Photo or Receipt
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Our AI vision instantly logs items and predicts expiration times.
            </p>
          </div>
        </div>

        <ScanUpload onScanned={handleScanned} />
      </section>

      {result && (
        <section className="animate-jelly-pop rounded-3xl border-2 border-emerald-300 bg-emerald-50/80 p-5 dark:border-emerald-700 dark:bg-emerald-950/70 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-2xl animate-bounce">
              {result.length > 0 ? '🎉' : '🤔'}
            </span>
            <h2 className="text-base font-black text-emerald-950 dark:text-emerald-100">
              {result.length === 0
                ? 'No items detected'
                : `Awesome! Added ${result.length} item${result.length === 1 ? '' : 's'}`}
            </h2>
          </div>

          {result.length > 0 && (
            <ul className="mb-4 space-y-1.5 pl-1">
              {result.map((i) => (
                <li key={i.id} className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                  <span className="text-emerald-500 text-base">✓</span>
                  <span>{i.item_name}</span>
                  <span className="text-emerald-700/70 dark:text-emerald-400/80 font-normal">
                    · {i.quantity} {i.unit} ({i.category})
                  </span>
                </li>
              ))}
            </ul>
          )}

          <button
            onClick={onViewInventory}
            className="duo-btn-emerald px-4 py-2 text-xs cursor-pointer flex items-center gap-1.5"
          >
            <span>View In Inventory</span>
            <span>→</span>
          </button>
        </section>
      )}
    </div>
  )
}
