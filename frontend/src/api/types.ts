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

export interface FridgeItemPayload {
  item_name: string
  category: string
  quantity: number
  unit: string
  image_url?: string | null
  expiration_date?: string | null // YYYY-MM-DD
  expiration_is_estimated?: boolean
  icon_key?: string | null
}

export interface FridgeItem extends FridgeItemPayload {
  id: string
  user_id: string
  expiration_is_estimated: boolean
  icon_key: string | null
  is_consumed: boolean
  created_at: string
  updated_at: string
}

export interface RecipeIngredient {
  name: string
  quantity?: number | null
  unit?: string | null
  optional?: boolean
  in_fridge?: boolean
}

export interface ExtractedFridgeItem {
  item_name: string
  category: string
  quantity: number
  unit: string
  expiration_date?: string | null
  expiration_is_estimated: boolean
  icon_key?: string | null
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
}

export interface GeneratedRecipe {
  title: string
  steps: string[]
  prep_minutes?: number | null
  meal_type?: string | null
  category?: string | null
  ingredients: RecipeIngredient[]
}
