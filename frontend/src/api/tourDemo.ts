import i18n from '../i18n'
import type {
  ConsumeDishEstimateResponse,
  ConsumePreviewResponse,
  FridgeItem,
  Recipe,
  RecipeGenerateResponse,
} from './types'

const now = new Date('2025-03-01T12:00:00Z').toISOString()

const item = (
  id: string,
  item_name: string,
  category: string,
  quantity: number,
  unit: string,
  icon_key: string,
  days: number | null,
): FridgeItem => ({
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
  risk_label:
    category === 'Meat'
      ? i18n.t('tourDemoUi.riskLabels.meatOrPoultry')
      : category === 'Dairy'
        ? i18n.t('tourDemoUi.riskLabels.dairyOrEggs')
        : null,
  is_consumed: false, created_at: now, updated_at: now,
})

function buildTourItems(): FridgeItem[] {
  return [
    item('demo-1', i18n.t('tourDemoUi.items.organicEggs'), 'Dairy', 1, i18n.t('tourDemoUi.units.carton'), 'egg', 2),
    item('demo-2', i18n.t('tourDemoUi.items.babySpinach'), 'Produce', 1, i18n.t('tourDemoUi.units.bag'), 'spinach', 4),
    item('demo-3', i18n.t('tourDemoUi.items.cherryTomatoes'), 'Produce', 6, i18n.t('tourDemoUi.units.items'), 'tomato', 6),
    item('demo-4', i18n.t('tourDemoUi.items.cheddarCheese'), 'Dairy', 1, i18n.t('tourDemoUi.units.block'), 'cheese', 18),
    item('demo-5', i18n.t('tourDemoUi.items.oatMilk'), 'Beverage', 1, i18n.t('tourDemoUi.units.carton'), 'milk', null),
    item('demo-6', i18n.t('tourDemoUi.items.sourdoughBread'), 'Bakery', 1, i18n.t('tourDemoUi.units.loaf'), 'bread', 3),
    item('demo-7', i18n.t('tourDemoUi.items.avocados'), 'Produce', 2, i18n.t('tourDemoUi.units.items'), 'avocado', 5),
    item('demo-8', i18n.t('tourDemoUi.items.roastedChicken'), 'Meat', 1, i18n.t('tourDemoUi.units.pack'), 'chicken', 2),
    item('demo-9', i18n.t('tourDemoUi.items.blueberries'), 'Produce', 1, i18n.t('tourDemoUi.units.punnet'), 'blueberry', 4),
  ]
}

export const tourItems: FridgeItem[] = buildTourItems()

function buildRecipes(): Recipe[] {
  return [
    {
      id: 'recipe-1',
      user_id: 'tour-demo',
      title: i18n.t('tourDemoUi.recipes.spinachEggToast.title'),
      steps: [
        i18n.t('tourDemoUi.recipes.spinachEggToast.step1'),
        i18n.t('tourDemoUi.recipes.spinachEggToast.step2'),
        i18n.t('tourDemoUi.recipes.spinachEggToast.step3'),
      ],
      prep_minutes: 15,
      meal_type: i18n.t('tourDemoUi.mealTypes.breakfast'),
      category: i18n.t('tourDemoUi.recipeCategories.quickMeals'),
      ingredients: [
        { name: i18n.t('tourDemoUi.ingredients.eggs'), in_fridge: true },
        { name: i18n.t('tourDemoUi.ingredients.spinach'), in_fridge: true },
        { name: i18n.t('tourDemoUi.ingredients.sourdough'), in_fridge: true },
      ],
      image_url: null,
      is_saved: true,
      created_at: now,
      updated_at: now,
      can_make: true,
    },
    {
      id: 'recipe-2',
      user_id: 'tour-demo',
      title: i18n.t('tourDemoUi.recipes.tomatoCheddarMelt.title'),
      steps: [
        i18n.t('tourDemoUi.recipes.tomatoCheddarMelt.step1'),
        i18n.t('tourDemoUi.recipes.tomatoCheddarMelt.step2'),
        i18n.t('tourDemoUi.recipes.tomatoCheddarMelt.step3'),
      ],
      prep_minutes: 20,
      meal_type: i18n.t('tourDemoUi.mealTypes.lunch'),
      category: i18n.t('tourDemoUi.recipeCategories.comfortFood'),
      ingredients: [
        { name: i18n.t('tourDemoUi.ingredients.tomatoes'), in_fridge: true },
        { name: i18n.t('tourDemoUi.ingredients.cheddar'), in_fridge: true },
      ],
      image_url: null,
      is_saved: false,
      created_at: now,
      updated_at: now,
      can_make: true,
    },
  ]
}

export function tourDemoResponse(path: string): unknown | undefined {
  if (path === '/fridge-items') return buildTourItems()
  if (path === '/recipes') return buildRecipes()
  if (path === '/recipes/generate') {
    const missing = [
      i18n.t('tourDemoUi.generated.missingButter'),
      i18n.t('tourDemoUi.generated.missingOliveOil'),
    ].join(', ')
    return {
      reply: i18n.t('tourDemoUi.generated.reply', {
        recipeCount: 2,
        itemCount: 9,
        readyCount: 1,
        missing,
      }),
      recipes: [
        {
          title: i18n.t('tourDemoUi.recipes.greenGardenOmelette.title'),
          steps: [
            i18n.t('tourDemoUi.recipes.greenGardenOmelette.step1'),
            i18n.t('tourDemoUi.recipes.greenGardenOmelette.step2'),
            i18n.t('tourDemoUi.recipes.greenGardenOmelette.step3'),
          ],
          prep_minutes: 12,
          meal_type: i18n.t('tourDemoUi.mealTypes.breakfast'),
          category: i18n.t('tourDemoUi.recipeCategories.quickMeals'),
          ingredients: [
            { name: i18n.t('tourDemoUi.ingredients.eggs'), in_fridge: true },
            { name: i18n.t('tourDemoUi.ingredients.spinach'), in_fridge: true },
            { name: i18n.t('tourDemoUi.ingredients.tomatoes'), in_fridge: true },
          ],
          can_make: true,
          missing_ingredients: [],
        },
        {
          title: i18n.t('tourDemoUi.recipes.cheddarTomatoToast.title'),
          steps: [
            i18n.t('tourDemoUi.recipes.cheddarTomatoToast.step1'),
            i18n.t('tourDemoUi.recipes.cheddarTomatoToast.step2'),
            i18n.t('tourDemoUi.recipes.cheddarTomatoToast.step3'),
          ],
          prep_minutes: 10,
          meal_type: i18n.t('tourDemoUi.mealTypes.lunch'),
          category: i18n.t('tourDemoUi.recipeCategories.quickMeals'),
          ingredients: [
            { name: i18n.t('tourDemoUi.ingredients.sourdough'), in_fridge: true },
            { name: i18n.t('tourDemoUi.ingredients.tomatoes'), in_fridge: true },
            { name: i18n.t('tourDemoUi.ingredients.cheddar'), in_fridge: true },
            { name: i18n.t('tourDemoUi.ingredients.butter'), in_fridge: false },
          ],
          can_make: false,
          missing_ingredients: [i18n.t('tourDemoUi.ingredients.butter')],
        },
      ],
    } satisfies RecipeGenerateResponse
  }
  if (path === '/scans/preview') {
    return {
      scan_summary: i18n.t('tourDemoUi.scan.summary', { count: 3 }),
      detected_items: [
        { item_name: i18n.t('tourDemoUi.items.organicEggs'), category: 'Dairy', quantity: 1, unit: i18n.t('tourDemoUi.units.carton'), expiration_date: null, expiration_is_estimated: false, icon_key: 'egg' },
        { item_name: i18n.t('tourDemoUi.items.babySpinach'), category: 'Produce', quantity: 1, unit: i18n.t('tourDemoUi.units.bag'), expiration_date: null, expiration_is_estimated: false, icon_key: 'spinach' },
        { item_name: i18n.t('tourDemoUi.items.cherryTomatoes'), category: 'Produce', quantity: 6, unit: i18n.t('tourDemoUi.units.items'), expiration_date: null, expiration_is_estimated: false, icon_key: 'tomato' },
      ],
    }
  }
  if (path === '/consume/preview') {
    const carton = i18n.t('tourDemoUi.units.carton')
    const block = i18n.t('tourDemoUi.units.block')
    const loaf = i18n.t('tourDemoUi.units.loaf')
    return {
      entries: [
        { id: 'demo-consume-1', spoken_text: i18n.t('tourDemoUi.consume.spokenTwoEggs'), status: 'needs_clarification', item_id: 'demo-1', item_name: i18n.t('tourDemoUi.items.organicEggs'), category: 'Dairy', icon_key: 'egg', unit: carton, quantity_before: 1, amount_consumed: null, quantity_after: null, unsure: true, clarification: i18n.t('tourDemoUi.consume.eggsClarification', { count: 1, unit: carton }), alternative_item_ids: [], suggested_item_id: null, suggestion_reason: null },
        { id: 'demo-consume-2', spoken_text: i18n.t('tourDemoUi.consume.spokenSomeCheese'), status: 'needs_clarification', item_id: 'demo-4', item_name: i18n.t('tourDemoUi.items.cheddarCheese'), category: 'Dairy', icon_key: 'cheese', unit: block, quantity_before: 1, amount_consumed: null, quantity_after: null, unsure: true, clarification: i18n.t('tourDemoUi.consume.cheeseClarification', { count: 1, unit: block }), alternative_item_ids: [], suggested_item_id: null, suggestion_reason: null },
        { id: 'demo-consume-3', spoken_text: i18n.t('tourDemoUi.consume.spokenHalfTheBread'), status: 'ready', item_id: 'demo-6', item_name: i18n.t('tourDemoUi.items.sourdoughBread'), category: 'Bakery', icon_key: 'bread', unit: loaf, quantity_before: 1, amount_consumed: 0.5, quantity_after: 0.5, unsure: false, clarification: null, alternative_item_ids: [], suggested_item_id: null, suggestion_reason: null },
        { id: 'demo-consume-4', spoken_text: i18n.t('tourDemoUi.consume.spokenBowlOfRice'), status: 'not_found', item_id: null, item_name: null, category: null, icon_key: null, unit: null, quantity_before: null, amount_consumed: null, quantity_after: null, unsure: false, clarification: null, alternative_item_ids: [], suggested_item_id: null, suggestion_reason: null },
      ],
    } satisfies ConsumePreviewResponse
  }
  if (path === '/consume/estimate-dish') {
    const dishName = i18n.t('tourDemoUi.estimateDish.dishName')
    const recipeTitle = i18n.t('tourDemoUi.estimateDish.recipeTitle')
    const dough = i18n.t('tourDemoUi.ingredients.dough')
    return {
      dish_name: dishName,
      servings: 2,
      source: 'saved_recipe',
      recipe_id: 'recipe-3',
      recipe_title: recipeTitle,
      reply: i18n.t('tourDemoUi.estimateDish.reply', {
        dish: dishName,
        servings: 2,
        recipe: recipeTitle,
        ingredientCount: 4,
        matchedCount: 2,
        missing: dough,
      }),
      ingredients: [
        { name: i18n.t('tourDemoUi.ingredients.eggs'), requested_quantity: 4, requested_unit: i18n.t('tourDemoUi.units.items'), optional: false, matched_item_id: 'demo-1', matched_item_name: i18n.t('tourDemoUi.items.organicEggs'), matched_item_unit: i18n.t('tourDemoUi.units.carton'), available_quantity: 1, package_size_quantity: 12, package_size_unit: i18n.t('tourDemoUi.units.eggs'), amount_consumed: 0.34, availability_status: 'enough', status_message: i18n.t('tourDemoUi.estimateDish.willUseEggs', { quantity: 4 }), needs_package_size: false, needs_conversion: false, suggested_package_unit: null },
        { name: dough, requested_quantity: 400, requested_unit: i18n.t('tourDemoUi.units.grams'), optional: false, matched_item_id: null, matched_item_name: null, matched_item_unit: null, available_quantity: null, package_size_quantity: null, package_size_unit: null, amount_consumed: null, availability_status: 'missing', status_message: i18n.t('tourDemoUi.estimateDish.notInFridge'), needs_package_size: false, needs_conversion: false, suggested_package_unit: null },
      ],
    } satisfies ConsumeDishEstimateResponse
  }
  return undefined
}
