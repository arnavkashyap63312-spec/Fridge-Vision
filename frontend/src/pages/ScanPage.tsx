import { useState } from 'react'
import ScanUpload from '../components/ScanUpload'
import type { FridgeItem } from '../api/types'

interface Props {
  onViewInventory: () => void
}

export default function ScanPage({ onViewInventory }: Props) {
  const [result, setResult] = useState<FridgeItem[] | null>(null)

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Scan a photo or receipt</h2>
        <ScanUpload onScanned={setResult} />
      </section>

      {result && (
        <section className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <h2 className="mb-2 font-semibold text-emerald-900">
            {result.length === 0 ? 'No items detected' : `Added ${result.length} item${result.length === 1 ? '' : 's'}`}
          </h2>
          <ul className="mb-3 list-inside list-disc text-sm text-emerald-900">
            {result.map((i) => (
              <li key={i.id}>
                {i.item_name} · {i.quantity} {i.unit}
              </li>
            ))}
          </ul>
          <button onClick={onViewInventory} className="text-sm font-medium text-emerald-700 underline">
            View inventory
          </button>
        </section>
      )}
    </div>
  )
}
