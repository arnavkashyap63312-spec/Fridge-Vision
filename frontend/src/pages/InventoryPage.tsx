import ItemCard from '../components/ItemCard'
import ItemForm from '../components/ItemForm'
import { useInventory } from '../hooks/useInventory'

export default function InventoryPage() {
  const { items, loading, error, add, update, consume } = useInventory()

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Add item</h2>
        <ItemForm submitLabel="Add" onSubmit={add} />
      </section>

      {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <section>
        <h2 className="mb-3 font-semibold">
          In the fridge {!loading && <span className="font-normal text-gray-500">({items.length})</span>}
        </h2>
        {loading ? (
          <p className="text-sm text-gray-500">Loading…</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-gray-500">Nothing here yet. Add an item or scan a photo.</p>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} onUpdate={update} onConsume={consume} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
