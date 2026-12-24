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

  const create = async (p: RecipePayload): Promise<Recipe> => {
    try {
      const created = await api.createRecipe(p)
      await refresh()
      return created
    } catch (e) {
      setError((e as Error).message)
      throw e
    }
  }

  const update = async (id: string, p: RecipePayload): Promise<Recipe> => {
    try {
      const updated = await api.updateRecipe(id, p)
      await refresh()
      return updated
    } catch (e) {
      setError((e as Error).message)
      throw e
    }
  }

  const remove = async (id: string) => {
    try {
      await api.deleteRecipe(id)
      setRecipes((prev) => prev.filter((r) => r.id !== id))
      setError(null)
    } catch (e) {
      setError((e as Error).message)
      throw e
    }
  }

  const toggleSave = async (id: string, is_saved: boolean): Promise<Recipe> => {
    const updated = await api.setRecipeSaved(id, is_saved)
    setRecipes((prev) => prev.map((r) => (r.id === id ? updated : r)))
    return updated
  }

  const choosePhoto = async (id: string, photoId: number): Promise<Recipe> => {
    try {
      const updated = await api.selectRecipePhoto(id, photoId)
      setRecipes((prev) => prev.map((r) => (r.id === id ? updated : r)))
      setError(null)
      return updated
    } catch (e) {
      setError((e as Error).message)
      throw e
    }
  }

  const uploadPhoto = async (id: string, file: File): Promise<Recipe> => {
    try {
      const updated = await api.uploadRecipePhoto(id, file)
      setRecipes((prev) => prev.map((r) => (r.id === id ? updated : r)))
      setError(null)
      return updated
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
    create,
    update,
    remove,
    toggleSave,
    choosePhoto,
    uploadPhoto,
  }
}
