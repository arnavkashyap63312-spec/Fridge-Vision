import { useCallback, useEffect, useState } from 'react'
import * as api from '../api/client'
import type { Recipe, RecipePayload } from '../api/types'

export function useRecipes() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.listRecipes()
      setRecipes(data)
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
    recipes,
    loading,
    error,
    refresh,
    create: (p: RecipePayload) => run(() => api.createRecipe(p)),
    update: (id: string, p: RecipePayload) => run(() => api.updateRecipe(id, p)),
    remove: (id: string) => run(() => api.deleteRecipe(id)),
  }
}
