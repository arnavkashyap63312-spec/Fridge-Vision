import type {
  ConsumeDishEstimateResponse,
  ConsumePreviewResponse,
  FridgeItem,
  Recipe,
  RecipeGenerateResponse,
} from './types'

const now = new Date('2025-03-01T12:00:00Z').toISOString()
const item = (id: string, item_name: string, category: string, quantity: number, unit: string, icon_key: string, days: number | null): FridgeItem => ({
  id, user_id: 'tour-demo', item_name, category, quantity, unit, icon_key,
  image_url: null,
  expiration_date: days === null ? null : new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10),
  expiration_is_estimated: false,
  storage_location: 'fridge',
  added_date: new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10),
  is_opened: false,
  foodkeeper_id: null,
  foodkeeper_name: null,
  foodkeeper_match_method: null,
  storage_note: null,
  check_snoozed_date: null,
  needs_check: false,
  check_reason: null,
  is_high_risk: ['Dairy', 'Meat'].includes(category),
  risk_label: category === 'Meat' ? 'meat or poultry' : category === 'Dairy' ? 'dairy or eggs' : null,
  is_consumed: false, created_at: now, updated_at: now,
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
  if (path === '/recipes/generate') return {
    reply: '2 recipes from your 9 fridge items; 1 uses only what you already have. Missing ingredients across these ideas: butter, olive oil.',
    recipes: [
      { title: 'Green garden omelette', steps: ['Whisk eggs.', 'Fold through spinach and tomatoes.', 'Cook gently until just set.'], prep_minutes: 12, meal_type: 'Breakfast', category: 'Quick meals', ingredients: [{ name: 'Eggs', in_fridge: true }, { name: 'Spinach', in_fridge: true }, { name: 'Tomatoes', in_fridge: true }], can_make: true, missing_ingredients: [] },
      { title: 'Cheddar tomato toast', steps: ['Toast sourdough.', 'Top with tomato and cheddar.', 'Broil until melted.'], prep_minutes: 10, meal_type: 'Lunch', category: 'Quick meals', ingredients: [{ name: 'Sourdough', in_fridge: true }, { name: 'Tomatoes', in_fridge: true }, { name: 'Cheddar', in_fridge: true }, { name: 'Butter', in_fridge: false }], can_make: false, missing_ingredients: ['Butter'] },
    ],
  } satisfies RecipeGenerateResponse
  if (path === '/scans/preview') return {
    scan_summary: '3 items found. Review before adding them to your inventory.',
    detected_items: [
      { item_name: 'Organic eggs', category: 'Dairy', quantity: 1, unit: 'carton', expiration_date: null, expiration_is_estimated: false, icon_key: 'egg' },
      { item_name: 'Baby spinach', category: 'Produce', quantity: 1, unit: 'bag', expiration_date: null, expiration_is_estimated: false, icon_key: 'spinach' },
      { item_name: 'Cherry tomatoes', category: 'Produce', quantity: 6, unit: 'items', expiration_date: null, expiration_is_estimated: false, icon_key: 'tomato' },
    ],
  }
  if (path === '/consume/preview') return {
    entries: [
      { id: 'demo-consume-1', spoken_text: '2 eggs', status: 'needs_clarification', item_id: 'demo-1', item_name: 'Organic eggs', category: 'Dairy', icon_key: 'egg', unit: 'carton', quantity_before: 1, amount_consumed: null, quantity_after: null, unsure: true, clarification: 'How much of the egg carton did you use? You have 1 carton.', alternative_item_ids: [], suggested_item_id: null, suggestion_reason: null },
      { id: 'demo-consume-2', spoken_text: 'some cheese', status: 'needs_clarification', item_id: 'demo-4', item_name: 'Cheddar cheese', category: 'Dairy', icon_key: 'cheese', unit: 'block', quantity_before: 1, amount_consumed: null, quantity_after: null, unsure: true, clarification: 'How much cheddar cheese did you eat? You have 1 block.', alternative_item_ids: [], suggested_item_id: null, suggestion_reason: null },
      { id: 'demo-consume-3', spoken_text: 'half the bread', status: 'ready', item_id: 'demo-6', item_name: 'Sourdough bread', category: 'Bakery', icon_key: 'bread', unit: 'loaf', quantity_before: 1, amount_consumed: 0.5, quantity_after: 0.5, unsure: false, clarification: null, alternative_item_ids: [], suggested_item_id: null, suggestion_reason: null },
      { id: 'demo-consume-4', spoken_text: 'a bowl of rice', status: 'not_found', item_id: null, item_name: null, category: null, icon_key: null, unit: null, quantity_before: null, amount_consumed: null, quantity_after: null, unsure: false, clarification: null, alternative_item_ids: [], suggested_item_id: null, suggestion_reason: null },
    ],
  } satisfies ConsumePreviewResponse
  if (path === '/consume/estimate-dish') return {
    dish_name: 'pizza',
    servings: 2,
    source: 'saved_recipe',
    recipe_id: 'recipe-3',
    recipe_title: 'Homemade pizza',
    reply: '“pizza” for 2 servings estimated from your saved recipe “Homemade pizza”: 4 ingredients, 2 matched to your fridge. Not in your fridge: dough.',
    ingredients: [
      { name: 'Eggs', requested_quantity: 4, requested_unit: 'items', optional: false, matched_item_id: 'demo-1', matched_item_name: 'Organic eggs', matched_item_unit: 'carton', available_quantity: 1, package_size_quantity: 12, package_size_unit: 'eggs', amount_consumed: 0.34, availability_status: 'enough', status_message: 'Will use 4 eggs', needs_package_size: false, needs_conversion: false, suggested_package_unit: null },
      { name: 'Dough', requested_quantity: 400, requested_unit: 'g', optional: false, matched_item_id: null, matched_item_name: null, matched_item_unit: null, available_quantity: null, package_size_quantity: null, package_size_unit: null, amount_consumed: null, availability_status: 'missing', status_message: 'Not in your fridge', needs_package_size: false, needs_conversion: false, suggested_package_unit: null },
    ],
  } satisfies ConsumeDishEstimateResponse
  return undefined
}
