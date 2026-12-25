import type { FridgeItem, GeneratedRecipe, Recipe } from './types'

const now = new Date('2025-03-01T12:00:00Z').toISOString()
const item = (id: string, item_name: string, category: string, quantity: number, unit: string, icon_key: string, days: number | null): FridgeItem => ({
  id, user_id: 'tour-demo', item_name, category, quantity, unit, icon_key,
  image_url: null,
  expiration_date: days === null ? null : new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10),
  expiration_is_estimated: false, is_consumed: false, created_at: now, updated_at: now,
})

export const tourItems: FridgeItem[] = [
  item('demo-1', 'Organic eggs', 'Dairy', 1, 'carton', 'egg', 2),
  item('demo-2', 'Baby spinach', 'Produce', 1, 'bag', 'spinach', 4),
  item('demo-3', 'Cherry tomatoes', 'Produce', 6, 'items', 'tomato', 6),
  item('demo-4', 'Cheddar cheese', 'Dairy', 1, 'block', 'cheese', 18),
  item('demo-5', 'Oat milk', 'Beverage', 1, 'carton', 'milk', null),
  item('demo-6', 'Sourdough bread', 'Bakery', 1, 'loaf', 'bread', 3),
  item('demo-7', 'Avocados', 'Produce', 2, 'items', 'avocado', 5),
  item('demo-8', 'Roasted chicken', 'Meat', 1, 'pack', 'chicken', 2),
  item('demo-9', 'Blueberries', 'Produce', 1, 'punnet', 'blueberry', 4),
]

const recipes: Recipe[] = [
  { id: 'recipe-1', user_id: 'tour-demo', title: 'Spinach & egg toast', steps: ['Toast the sourdough.', 'Wilt spinach and cook the eggs.', 'Pile everything on toast.'], prep_minutes: 15, meal_type: 'Breakfast', category: 'Quick meals', ingredients: [{ name: 'Eggs', in_fridge: true }, { name: 'Spinach', in_fridge: true }, { name: 'Sourdough', in_fridge: true }], image_url: null, is_saved: true, created_at: now, updated_at: now, can_make: true },
  { id: 'recipe-2', user_id: 'tour-demo', title: 'Tomato cheddar melt', steps: ['Slice tomatoes.', 'Add cheddar to toast.', 'Broil until golden.'], prep_minutes: 20, meal_type: 'Lunch', category: 'Comfort food', ingredients: [{ name: 'Tomatoes', in_fridge: true }, { name: 'Cheddar', in_fridge: true }], image_url: null, is_saved: false, created_at: now, updated_at: now, can_make: true },
]

export function tourDemoResponse(path: string): unknown | undefined {
  if (path === '/fridge-items') return tourItems
  if (path === '/recipes') return recipes
  if (path === '/recipes/generate') return [
    { title: 'Green garden omelette', steps: ['Whisk eggs.', 'Fold through spinach and tomatoes.', 'Cook gently until just set.'], prep_minutes: 12, meal_type: 'Breakfast', category: 'Quick meals', ingredients: [{ name: 'Eggs', in_fridge: true }, { name: 'Spinach', in_fridge: true }, { name: 'Tomatoes', in_fridge: true }] },
    { title: 'Cheddar tomato toast', steps: ['Toast sourdough.', 'Top with tomato and cheddar.', 'Broil until melted.'], prep_minutes: 10, meal_type: 'Lunch', category: 'Quick meals', ingredients: [{ name: 'Sourdough', in_fridge: true }, { name: 'Tomatoes', in_fridge: true }, { name: 'Cheddar', in_fridge: true }] },
  ] satisfies GeneratedRecipe[]
  if (path === '/scans/preview') return {
    scan_summary: '3 items found. Review before adding them to your inventory.',
    detected_items: [
      { item_name: 'Organic eggs', category: 'Dairy', quantity: 1, unit: 'carton', expiration_date: null, expiration_is_estimated: false, icon_key: 'egg' },
      { item_name: 'Baby spinach', category: 'Produce', quantity: 1, unit: 'bag', expiration_date: null, expiration_is_estimated: false, icon_key: 'spinach' },
      { item_name: 'Cherry tomatoes', category: 'Produce', quantity: 6, unit: 'items', expiration_date: null, expiration_is_estimated: false, icon_key: 'tomato' },
    ],
  }
  return undefined
}
