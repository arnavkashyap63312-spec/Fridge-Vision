import { useState } from 'react'
import InventoryPage from './pages/InventoryPage'
import AddItemPage from './pages/AddItemPage'
import ScanPage from './pages/ScanPage'

type Tab = 'inventory' | 'add' | 'scan'

export default function App() {
  const [tab, setTab] = useState<Tab>('inventory')

  const tabClass = (t: Tab) =>
    `rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
      tab === t ? 'bg-emerald-600 text-white' : 'text-gray-600 hover:bg-gray-100'
    }`

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <h1 className="text-lg font-bold">🧊 Fridge Vision</h1>
          <nav className="flex gap-1.5">
            <button className={tabClass('inventory')} onClick={() => setTab('inventory')}>
              Inventory
            </button>
            <button className={tabClass('add')} onClick={() => setTab('add')}>
              + Add Item
            </button>
            <button className={tabClass('scan')} onClick={() => setTab('scan')}>
              Scan
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-6">
        {tab === 'inventory' ? (
          <InventoryPage onNavigateToAdd={() => setTab('add')} />
        ) : tab === 'add' ? (
          <AddItemPage onViewInventory={() => setTab('inventory')} />
        ) : (
          <ScanPage onViewInventory={() => setTab('inventory')} />
        )}
      </main>
    </div>
  )
}
