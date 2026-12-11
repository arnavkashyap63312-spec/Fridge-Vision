import { useState, useMemo } from 'react'
import { useRecipes } from '../hooks/useRecipes'
import RecipeCard from '../components/RecipeCard'
import RecipeDetailModal from '../components/RecipeDetailModal'
import RecipeFormModal from '../components/RecipeFormModal'
import AIRecipeModal from '../components/AIRecipeModal'
import Confetti from '../components/Confetti'
import type { Recipe, RecipePayload } from '../api/types'

type FilterStatus = 'all' | 'ready' | 'missing'

export default function RecipesPage() {
  const { recipes, loading, error, create, update, remove } = useRecipes()

  const [searchQuery,      setSearchQuery]      = useState('')
  const [filterStatus,     setFilterStatus]     = useState<FilterStatus>('all')
  const [selectedMealType, setSelectedMealType] = useState<string>('all')
  const [showConfetti,     setShowConfetti]     = useState(false)

  const [viewingRecipe,    setViewingRecipe]    = useState<Recipe | null>(null)
  const [editingRecipe,    setEditingRecipe]    = useState<Recipe | null>(null)
  const [isCreateOpen,     setIsCreateOpen]     = useState(false)
  const [draftRecipe,      setDraftRecipe]      = useState<RecipePayload | null>(null)
  const [draftKey,         setDraftKey]         = useState(0)
  const [isAIGenerateOpen, setIsAIGenerateOpen] = useState(false)
  const [aiModalKey,       setAiModalKey]       = useState(0)

  const mealTypes = useMemo(() => {
    const set = new Set<string>()
    for (const r of recipes) {
      if (r.meal_type && r.meal_type.trim()) set.add(r.meal_type.trim())
    }
    return Array.from(set)
  }, [recipes])

  const readyCount   = useMemo(() => recipes.filter((r) => r.can_make).length,  [recipes])
  const missingCount = useMemo(() => recipes.filter((r) => !r.can_make).length, [recipes])

  const filteredRecipes = useMemo(() => {
    return recipes.filter((r) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const hit =
          r.title.toLowerCase().includes(q) ||
          r.category?.toLowerCase().includes(q) ||
          r.ingredients.some((i) => i.name.toLowerCase().includes(q))
        if (!hit) return false
      }
      if (filterStatus === 'ready'   && !r.can_make) return false
      if (filterStatus === 'missing' &&  r.can_make) return false
      if (selectedMealType !== 'all') {
        if ((r.meal_type || '').toLowerCase() !== selectedMealType.toLowerCase()) return false
      }
      return true
    })
  }, [recipes, searchQuery, filterStatus, selectedMealType])

  const handleCreateRecipe = async (payload: RecipePayload) => {
    await create(payload)
    setIsCreateOpen(false)
    setDraftRecipe(null)
    setShowConfetti(true)
  }

  const handleSaveGeneratedRecipe = async (payload: RecipePayload) => {
    await create(payload)
    setShowConfetti(true)
  }

  const handleEditGeneratedRecipe = (draft: RecipePayload) => {
    setIsAIGenerateOpen(false)
    setDraftRecipe(draft)
    setDraftKey((k) => k + 1)
    setIsCreateOpen(true)
  }

  const openAIGenerator = () => {
    setAiModalKey((k) => k + 1)
    setIsAIGenerateOpen(true)
  }

  const handleUpdateRecipe = async (payload: RecipePayload) => {
    if (!editingRecipe) return
    await update(editingRecipe.id, payload)
    setEditingRecipe(null)
  }

  const handleReadyFilterClick = () => {
    setFilterStatus('ready')
    if (readyCount > 0) {
      setShowConfetti(true)
    }
  }

  return (
    <div className="space-y-5">
      {/* Celebration Confetti */}
      <Confetti trigger={showConfetti} onComplete={() => setShowConfetti(false)} />

      {/* ── Top Header ─────────────────────────────────────────── */}
      <div className="animate-duo-slide-up flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <span>Recipes</span>
            {!loading && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                {recipes.length}
              </span>
            )}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Cook delicious meals with what you already have.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openAIGenerator}
            className="duo-btn-purple px-4 py-2 text-xs cursor-pointer flex items-center gap-1.5"
          >
            <span>✨</span>
            <span>Generate with AI</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftRecipe(null)
              setIsCreateOpen(true)
            }}
            className="duo-btn-emerald px-4 py-2 text-xs cursor-pointer flex items-center gap-1.5"
          >
            <span>➕</span>
            <span>Add Recipe</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="animate-jelly-pop rounded-2xl bg-red-100 p-3.5 text-xs font-bold text-red-800 dark:bg-red-950/80 dark:text-red-300 border border-red-300 dark:border-red-800">
          ⚠️ {error}
        </div>
      )}

      {/* ── Filter and Search Bar ──────────────────────────────── */}
      {!loading && recipes.length > 0 && (
        <div className="animate-duo-slide-up rounded-3xl border border-gray-200/90 bg-white p-4 shadow-xs dark:border-white/8 dark:bg-[#1e2330] space-y-3">
          {/* Search Input */}
          <div className="relative">
            <span className="absolute inset-y-0 left-3 flex items-center text-gray-400 text-sm pointer-events-none">
              🔍
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search recipes by title, ingredients, cuisine…"
              className="w-full rounded-2xl border border-gray-200 bg-gray-50/70 py-2.5 pl-9 pr-3 text-xs font-medium text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-gray-500 dark:focus:bg-white/8 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-3 flex items-center text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Duolingo 3D Filter Chips */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100 dark:border-white/6 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFilterStatus('all')}
                className={`px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                  filterStatus === 'all'
                    ? 'duo-btn-emerald'
                    : 'duo-btn-neutral text-gray-600 dark:text-gray-300'
                }`}
              >
                All ({recipes.length})
              </button>

              <button
                type="button"
                onClick={handleReadyFilterClick}
                className={`px-3 py-1.5 text-xs font-extrabold cursor-pointer flex items-center gap-1.5 ${
                  filterStatus === 'ready'
                    ? 'duo-btn-emerald glow-emerald'
                    : 'duo-btn-neutral border-emerald-300 text-emerald-800 dark:text-emerald-300'
                }`}
              >
                <span>✨ Ready to Cook</span>
                <span className="rounded-full bg-emerald-200/80 px-1.5 py-0.2 text-[10px] font-black dark:bg-emerald-800">
                  {readyCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilterStatus('missing')}
                className={`px-3 py-1.5 text-xs font-extrabold cursor-pointer flex items-center gap-1.5 ${
                  filterStatus === 'missing'
                    ? 'duo-btn-amber'
                    : 'duo-btn-neutral text-amber-800 dark:text-amber-300'
                }`}
              >
                <span>⚠️ Missing Items</span>
                <span className="rounded-full bg-amber-200/80 px-1.5 py-0.2 text-[10px] font-black dark:bg-amber-800">
                  {missingCount}
                </span>
              </button>
            </div>

            {mealTypes.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">Meal:</span>
                <select
                  value={selectedMealType}
                  onChange={(e) => setSelectedMealType(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 dark:border-white/10 dark:bg-white/8 dark:text-gray-200 focus:outline-none"
                >
                  <option value="all">All Meals</option>
                  {mealTypes.map((mt) => (
                    <option key={mt} value={mt}>{mt}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Recipe List ────────────────────────────────────────── */}
      <div>
        {loading ? (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <li key={n} className="skeleton h-56 rounded-3xl" />
            ))}
          </ul>
        ) : recipes.length === 0 ? (
          <div className="animate-duo-slide-up flex flex-col items-center justify-center rounded-3xl border border-gray-200/90 bg-white p-8 sm:p-12 text-center shadow-xs dark:border-white/8 dark:bg-[#1e2330]">
            <span className="text-4xl mb-2">🍳</span>
            <p className="mt-1 text-base font-extrabold text-gray-800 dark:text-gray-100">
              No recipes saved yet
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 mb-5 max-w-sm">
              Add your favorite meals to get smart suggestions based on what's chilling in your fridge!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={openAIGenerator}
                className="duo-btn-purple px-5 py-2.5 text-xs cursor-pointer"
              >
                ✨ Generate with AI
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftRecipe(null)
                  setIsCreateOpen(true)
                }}
                className="duo-btn-emerald px-5 py-2.5 text-xs cursor-pointer"
              >
                ➕ Create Your First Recipe
              </button>
            </div>
          </div>
        ) : filteredRecipes.length === 0 ? (
          <div className="animate-duo-slide-up rounded-3xl border border-gray-200/90 bg-white p-8 text-center shadow-xs dark:border-white/8 dark:bg-[#1e2330]">
            <span className="text-3xl block mb-2">🍽️</span>
            <p className="mb-1 font-bold text-gray-800 dark:text-gray-200 text-sm">
              No recipes match your criteria
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
              Try adjusting your search terms or meal type filters.
            </p>
            <button
              type="button"
              onClick={() => { setSearchQuery(''); setFilterStatus('all'); setSelectedMealType('all') }}
              className="duo-btn-emerald px-4 py-2 text-xs cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 stagger-children">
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

      {/* Modals */}
      <RecipeDetailModal
        recipe={viewingRecipe}
        onClose={() => setViewingRecipe(null)}
        onEdit={(r) => setEditingRecipe(r)}
        onDelete={remove}
      />
      <AIRecipeModal
        key={aiModalKey}
        isOpen={isAIGenerateOpen}
        onClose={() => setIsAIGenerateOpen(false)}
        onSaveRecipe={handleSaveGeneratedRecipe}
        onEditBeforeSave={handleEditGeneratedRecipe}
      />
      <RecipeFormModal
        key={draftRecipe ? `draft-${draftKey}` : 'new-recipe'}
        initial={draftRecipe}
        isOpen={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false)
          setDraftRecipe(null)
        }}
        onSubmit={handleCreateRecipe}
      />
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
