import { useState } from 'react'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import ItemForm from '../components/ItemForm'
import { Button, Card } from '../components/ui'
import { useInventory } from '../hooks/useInventory'

interface Props {
  onViewInventory: () => void
}

export default function AddItemPage({ onViewInventory }: Props) {
  const { add } = useInventory()
  const [successItem, setSuccessItem] = useState<string | null>(null)

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-navy">Add Item</h1>
          <p className="mt-1 text-sm text-muted">
            Add groceries manually. The food icon updates automatically as you type.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={onViewInventory}>
          <ArrowLeft size={15} />
          <span>Inventory</span>
        </Button>
      </div>

      {successItem && (
        <div className="animate-fade-in flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-forest-border bg-forest-soft px-4 py-3 text-sm text-forest-soft-ink">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={17} />
            <span>
              Added <strong>{successItem}</strong> to your inventory.
            </span>
          </div>
          <Button variant="forest" size="sm" onClick={onViewInventory}>
            View inventory
          </Button>
        </div>
      )}

      <Card className="p-5 sm:p-6">
        <ItemForm
          submitLabel="Add to Inventory"
          onSubmit={async (payload) => {
            await add(payload)
            setSuccessItem(payload.item_name)
          }}
        />
      </Card>
    </div>
  )
}
