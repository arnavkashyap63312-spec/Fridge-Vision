import { useCallback, useEffect, useState } from 'react'
import * as api from '../api/client'
import type {
  FridgeItem,
  FridgeItemPayload,
  ItemDeleteResponse,
  SpoilageAction,
  SpoilageActionResponse,
  SpoilageUndoSnapshot,
  SpoilageUndoResponse,
  ConsumeUndoSnapshot,
} from '../api/types'

export function useInventory() {
  const [items, setItems] = useState<FridgeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true)
    try {
      setItems(await api.listItems())
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      if (showLoading) setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // Each mutation re-fetches; simplest way to stay in sync with the server.
  const run = async <T,>(fn: () => Promise<T>): Promise<T> => {
    try {
      const result = await fn()
      // Keep the current cards on screen so layout motion can animate the updated result.
      await refresh(false)
      return result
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
    consume: (id: string, amount?: number) =>
      run(async () => {
        const item = items.find((i) => i.id === id)
        if (!item || amount === undefined || amount >= item.quantity) {
          return api.consumeItem(id)
        }
        const remaining = Math.max(0, parseFloat((item.quantity - amount).toFixed(4)))
        if (remaining <= 0) {
          return api.consumeItem(id)
        }
        return api.updateItem(id, {
          item_name: item.item_name,
          category: item.category,
          quantity: remaining,
          unit: item.unit,
          image_url: item.image_url,
          expiration_date: item.expiration_date,
          expiration_is_estimated: item.expiration_is_estimated,
          icon_key: item.icon_key,
          storage_location: item.storage_location,
          added_date: item.added_date,
          is_opened: item.is_opened,
          recalculate_estimate: false,
        })
      }),
    applySpoilageAction: (id: string, action: SpoilageAction) =>
      run<SpoilageActionResponse>(() => api.applySpoilageAction(id, action)),
    undoSpoilageAction: (id: string, snapshot: SpoilageUndoSnapshot) =>
      run<SpoilageUndoResponse>(() => api.undoSpoilageAction(id, snapshot)),
    removeItem: (id: string) => run<ItemDeleteResponse>(() => api.consumeItem(id)),
    undoRemoveItem: (id: string, snapshot: SpoilageUndoSnapshot | ConsumeUndoSnapshot) =>
      run<ItemDeleteResponse>(() => api.undoDeleteItem(id, snapshot as ConsumeUndoSnapshot)),
  }
}
