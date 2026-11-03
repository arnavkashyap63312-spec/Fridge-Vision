import { useState, useMemo } from 'react'
import { useRecipes } from '../hooks/useRecipes'
import RecipeCard from '../components/RecipeCard'
import RecipeDetailModal from '../components/RecipeDetailModal'
import RecipeFormModal from '../components/RecipeFormModal'
import type { Recipe, RecipePayload } from '../api/types'

type FilterStatus = 'all' | 'ready' | 'missing'

export default function RecipesPage() {
  const { recipes, loading, error, create, update, remove } = useRecipes()

  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [selectedMealType, setSelectedMealType] = useState<string>('all')

  const [viewingRecipe, setViewingRecipe] = useState<Recipe | null>(null)
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  // Meal types present in current recipes
  const mealTypes = useMemo(() => {
    const set = new Set<string>()
    for (const r of recipes) {
      if (r.meal_type && r.meal_type.trim()) {
        set.add(r.meal_type.trim())
      }
    }
    return Array.from(set)
  }, [recipes])

  // Counts
  const readyCount = useMemo(() => recipes.filter((r) => r.can_make).length, [recipes])
  const missingCount = useMemo(() => recipes.filter((r) => !r.can_make).length, [recipes])

  // Filtered recipes
  const filteredRecipes = useMemo(() => {
    return recipes.filter((r) => {
      // 1. Search text filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim()
        const titleMatch = r.title.toLowerCase().includes(query)
        const categoryMatch = r.category?.toLowerCase().includes(query)
        const ingredientMatch = r.ingredients.some((i) => i.name.toLowerCase().includes(query))
        if (!titleMatch && !categoryMatch && !ingredientMatch) return false
      }

      // 2. Can make status filter
      if (filterStatus === 'ready' && !r.can_make) return false
      if (filterStatus === 'missing' && r.can_make) return false

      // 3. Meal type filter
      if (selectedMealType !== 'all') {
        if ((r.meal_type || '').toLowerCase() !== selectedMealType.toLowerCase()) {
          return false
        }
      }

      return true
    })
  }, [recipes, searchQuery, filterStatus, selectedMealType])

  const handleCreateRecipe = async (payload: RecipePayload) => {
    await create(payload)
    setIsCreateOpen(false)
  }

  const handleUpdateRecipe = async (payload: RecipePayload) => {
    if (!editingRecipe) return
    await update(editingRecipe.id, payload)
    setEditingRecipe(null)
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <span>🍳 Recipes</span>
            {!loading && (
              <span className="text-xs font-normal text-gray-500 dark:text-gray-400">
                ({recipes.length} total)
              </span>
            )}
          </h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            View, create, and manage delicious recipes with smart fridge tracking.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors flex items-center gap-1.5"
        >
          <span>+ Add Recipe</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Filter and Search Bar */}
      {!loading && recipes.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 space-y-3">
          {/* Search Input */}
          <div className="relative">
            <span className="absolute inset-y-0 left-3 flex items-center text-gray-400 text-xs">
              🔍
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search recipes by title, ingredients, cuisine..."
              className="w-full rounded-lg border border-gray-200 bg-gray-50/50 py-2 pl-8 pr-3 text-xs text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500 dark:focus:bg-gray-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-2.5 flex items-center text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                ✕
              </button>
            )}
          </div>

          {/* Quick Filter Chips */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100 dark:border-gray-800 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilterStatus('all')}
                className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                  filterStatus === 'all'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                }`}
              >
                All ({recipes.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('ready')}
                className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                  filterStatus === 'ready'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                }`}
              >
                ✨ Ready to Cook ({readyCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('missing')}
                className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                  filterStatus === 'missing'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-50 text-amber-800 border border-amber-200 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
              >
                ⚠️ Missing Items ({missingCount})
              </button>
            </div>

            {/* Meal Type Filter */}
            {mealTypes.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-gray-500 dark:text-gray-400">Meal:</span>
                <select
                  value={selectedMealType}
                  onChange={(e) => setSelectedMealType(e.target.value)}
                  className="rounded-md border border-gray-200 bg-white px-2 py-1 text-xs text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 focus:outline-none"
                >
                  <option value="all">All Meals</option>
                  {mealTypes.map((mt) => (
                    <option key={mt} value={mt}>
                      {mt}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Recipe List */}
      <div>
        {loading ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading recipes…</p>
        ) : recipes.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
            <span className="text-3xl block mb-2">📖</span>
            <p className="text-base font-semibold text-gray-700 dark:text-gray-200 mb-1">
              No recipes found
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
              Add your favorite recipes to keep track of what you can cook with your fridge inventory.
            </p>
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              + Create your first recipe
            </button>
          </div>
        ) : filteredRecipes.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500 shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
            <p className="mb-2 font-medium text-gray-700 dark:text-gray-200">
              No recipes match your current search and filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setFilterStatus('all')
                setSelectedMealType('all')
              }}
              className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 transition-colors"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {filteredRecipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                onView={(r) => setViewingRecipe(r)}
                onEdit={(r) => setEditingRecipe(r)}
                onDelete={remove}
              />
            ))}
          </ul>
        )}
      </div>

      {/* View Recipe Modal */}
      <RecipeDetailModal
        recipe={viewingRecipe}
        onClose={() => setViewingRecipe(null)}
        onEdit={(r) => setEditingRecipe(r)}
        onDelete={remove}
      />

      {/* Create Recipe Modal */}
      <RecipeFormModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateRecipe}
      />

      {/* Edit Recipe Modal */}
      <RecipeFormModal
        key={editingRecipe?.id}
        initial={editingRecipe}
        isOpen={Boolean(editingRecipe)}
        onClose={() => setEditingRecipe(null)}
        onSubmit={handleUpdateRecipe}
      />
    </div>
  )
}
