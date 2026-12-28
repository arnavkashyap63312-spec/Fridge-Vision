// Mirrors app/schemas/fridge.py. Keep in sync when the backend changes.

export const CATEGORIES = [
  'Dairy',
  'Produce',
  'Meat',
  'Bakery',
  'Pantry',
  'Beverage',
  'Other',
] as const

export type AllowedCategory = (typeof CATEGORIES)[number]

export type ScanType = 'fridge_photo' | 'receipt'

export const STORAGE_LOCATIONS = ['fridge', 'freezer', 'pantry'] as const
export type StorageLocation = (typeof STORAGE_LOCATIONS)[number]

export const STORAGE_LOCATION_LABELS: Record<StorageLocation, string> = {
  fridge: 'Fridge',
  freezer: 'Freezer',
  pantry: 'Pantry',
}

export type SpoilageAction = 'throw_out' | 'already_used' | 'keep_for_now'

export interface SpoilageUndoSnapshot {
  item_id: string
  is_consumed_before: boolean
  is_consumed_after: boolean
  check_snoozed_date_before: string | null
  check_snoozed_date_after: string | null
}

export interface SpoilageActionResponse {
  item: FridgeItem
  undo: SpoilageUndoSnapshot
  message: string
}

export interface SpoilageUndoResponse {
  item: FridgeItem
  message: string
}

export interface FridgeItemPayload {
  item_name: string
  name_en?: string | null
  category: string
  quantity: number
  unit: string
  package_size_quantity?: number | null
  package_size_unit?: string | null
  image_url?: string | null
  expiration_date?: string | null // YYYY-MM-DD
  expiration_is_estimated?: boolean
  icon_key?: string | null
  storage_location?: StorageLocation
  added_date?: string | null // YYYY-MM-DD
  is_opened?: boolean
  recalculate_estimate?: boolean
}

export interface FridgeItem extends FridgeItemPayload {
  id: string
  user_id: string
  expiration_is_estimated: boolean
  icon_key: string | null
  storage_location: StorageLocation
  added_date: string | null
  is_opened: boolean
  foodkeeper_id: number | null
  foodkeeper_name: string | null
  foodkeeper_match_method: string | null
  storage_note: string | null
  check_snoozed_date: string | null
  needs_check: boolean
  check_reason: string | null
  is_high_risk: boolean
  risk_label: string | null
  is_consumed: boolean
  created_at: string
  updated_at: string
}

export interface RecipeIngredient {
  name: string
  name_en?: string | null
  quantity?: number | null
  unit?: string | null
  optional?: boolean
  in_fridge?: boolean
  enough?: boolean | null
  availability_status?: string
  matched_item_id?: string | null
  matched_item_name?: string | null
  matched_item_unit?: string | null
  available_quantity?: number | null
  package_size_quantity?: number | null
  package_size_unit?: string | null
  available_display?: string | null
  needed_display?: string | null
  after_display?: string | null
  amount_to_deduct?: number | null
  needs_package_size?: boolean
  needs_conversion?: boolean
  suggested_package_unit?: string | null
  status_message?: string | null
}

export interface RecipeCookUpdate {
  item_id: string
  amount_consumed: number
}

export interface RecipeCookChange {
  item_id: string
  item_name: string
  unit: string
  quantity_before: number
  quantity_after: number
  display_before?: string | null
  display_after?: string | null
  removed: boolean
}

export interface RecipeCookResponse {
  message: string
  changes: RecipeCookChange[]
  undo: ConsumeUndoSnapshot[]
}

export interface ExtractedFridgeItem {
  item_name: string
  category: string
  quantity: number
  unit: string
  package_size_quantity?: number | null
  package_size_unit?: string | null
  expiration_date?: string | null
  expiration_is_estimated: boolean
  icon_key?: string | null
  confidence?: number | null
}

export interface ScanPreviewResponse {
  scan_summary: string
  detected_items: ExtractedFridgeItem[]
}

export interface RecipePayload {
  title: string
  steps: string[]
  prep_minutes?: number | null
  meal_type?: string | null
  category?: string | null
  ingredients: RecipeIngredient[]
  image_url?: string | null
  is_saved?: boolean
}

export interface Recipe extends RecipePayload {
  id: string
  user_id: string
  created_at: string
  updated_at: string
  can_make?: boolean
  is_saved: boolean
  image_credit_url?: string | null
}

export interface RecipePhotoOption {
  id: number
  preview_url: string
  page_url: string
  tags: string
  photographer: string
}

export interface RecipePhotoSearchResponse {
  query: string | null
  photos: RecipePhotoOption[]
}

export interface RecipeGenerateRequest {
  user_request?: string | null
  meal_type?: string | null
  dietary_filters?: string[]
  custom_exclude?: string[]
  language?: string
}

export interface DietaryConflict {
  filter: string
  ingredient: string
  optional?: boolean
}

export interface RecipeConflict {
  recipe_id: string
  title: string
  conflicts: DietaryConflict[]
}

export interface RecipeConflictsResponse {
  conflicts: RecipeConflict[]
}

export interface IngredientCheckResponse {
  conflicts: DietaryConflict[]
}

export interface GeneratedRecipe {
  title: string
  steps: string[]
  prep_minutes?: number | null
  meal_type?: string | null
  category?: string | null
  ingredients: RecipeIngredient[]
  can_make?: boolean
  missing_ingredients?: string[]
  dietary_conflicts?: DietaryConflict[]
}

export interface RecipeGenerateResponse {
  reply: string
  recipes: GeneratedRecipe[]
}

// Mirrors app/schemas/consume.py. Keep in sync when the backend changes.

export type ConsumeStatus =
  | 'ready'
  | 'needs_clarification'
  | 'needs_package_size'
  | 'not_found'

export interface ConsumePreviewEntry {
  id: string
  spoken_text: string
  status: ConsumeStatus
  item_id: string | null
  item_name: string | null
  category: string | null
  icon_key: string | null
  unit: string | null
  package_size_quantity?: number | null
  package_size_unit?: string | null
  quantity_before: number | null
  requested_quantity?: number | null
  requested_unit?: string | null
  amount_consumed: number | null
  quantity_after: number | null
  display_unit?: string | null
  display_before?: string | null
  display_amount?: string | null
  display_after?: string | null
  needs_package_size?: boolean
  needs_conversion?: boolean
  suggested_package_unit?: string | null
  unsure: boolean
  clarification: string | null
  alternative_item_ids: string[]
  suggested_item_id: string | null
  suggestion_reason: string | null
}

export interface ConsumeCalculateRequest {
  item_id: string
  requested_quantity: number
  requested_unit: string
}

export interface ConsumeCalculateResponse {
  status: ConsumeStatus
  item_id: string
  item_name: string
  item_unit: string
  package_size_quantity: number | null
  package_size_unit: string | null
  quantity_before: number
  amount_consumed: number | null
  quantity_after: number | null
  display_unit: string | null
  display_before: string | null
  display_amount: string | null
  display_after: string | null
  needs_package_size: boolean
  needs_conversion: boolean
  suggested_package_unit: string | null
  message: string | null
}

export interface ConsumePreviewResponse {
  entries: ConsumePreviewEntry[]
}

export interface ConsumeConfirmUpdate {
  item_id: string
  amount_consumed: number
}

export interface ConsumeUndoSnapshot {
  item_id: string
  quantity_before: number
  is_consumed_before: boolean
  quantity_after: number
  is_consumed_after: boolean
}

export interface ConsumeConfirmResponse {
  updated_items: FridgeItem[]
  undo: ConsumeUndoSnapshot[]
}

export interface ConsumeUndoResponse {
  updated_items: FridgeItem[]
}

export interface ConsumeDishIngredientRow {
  name: string
  requested_quantity: number | null
  requested_unit: string | null
  optional?: boolean
  matched_item_id: string | null
  matched_item_name: string | null
  matched_item_unit: string | null
  available_quantity: number | null
  package_size_quantity: number | null
  package_size_unit: string | null
  amount_consumed: number | null
  availability_status: string
  status_message: string | null
  needs_package_size?: boolean
  needs_conversion?: boolean
  suggested_package_unit: string | null
}

export interface ConsumeDishEstimateResponse {
  dish_name: string
  servings: number
  source: 'saved_recipe' | 'gemini_estimate'
  recipe_id: string | null
  recipe_title: string | null
  reply: string
  ingredients: ConsumeDishIngredientRow[]
}

export interface ItemDeleteResponse {
  item: FridgeItem
  undo: ConsumeUndoSnapshot
  message: string
}

// Mirrors app/schemas/estimation.py. Keep in sync when the backend changes.

export interface EstimatePreviewItem {
  item_id: string
  added_date?: string | null
}

export interface EstimatePreviewResult {
  item_id: string
  expiration_date: string | null
  expiration_is_estimated: boolean
  foodkeeper_id: number | null
  foodkeeper_name: string | null
  foodkeeper_match_method: string | null
  storage_note: string | null
  has_match: boolean
  no_match: boolean
}

export interface EstimatePreviewResponse {
  items: EstimatePreviewResult[]
}

export interface EstimateApplyItem {
  item_id: string
  added_date: string
  expiration_date?: string | null
  expiration_is_estimated: boolean
  foodkeeper_id?: number | null
  foodkeeper_name?: string | null
  foodkeeper_match_method?: string | null
  storage_note?: string | null
}

export interface EstimateApplyResponse {
  items: FridgeItem[]
  saved_count: number
  message: string
}
