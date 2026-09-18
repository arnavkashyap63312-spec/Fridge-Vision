import { useCallback, useEffect, useState } from 'react'
import * as api from '../api/client'
import type { FridgeItem, FridgeItemPayload } from '../api/types'

export function useInventory() {
  const [items, setItems] = useState<FridgeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await api.listItems())
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // Each mutation re-fetches; simplest way to stay in sync with the server.
  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn()
      await refresh()
    } catch (e) {
      setError((e as Error).message)
      throw e
    }
  }

  return {
    items,
    loading,
    error,
    refresh,
    add: (p: FridgeItemPayload) => run(() => api.addItem(p)),
    update: (id: string, p: FridgeItemPayload) => run(() => api.updateItem(id, p)),
    consume: (id: string) => run(() => api.consumeItem(id)),
  }
}
