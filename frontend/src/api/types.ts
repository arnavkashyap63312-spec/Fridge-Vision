// Mirrors app/schemas/fridge.py. Keep in sync when the backend changes.

export const CATEGORIES = ['Dairy', 'Produce', 'Meat', 'Bakery', 'Pantry', 'Beverage'] as const

export type ScanType = 'fridge_photo' | 'receipt'

export interface FridgeItemPayload {
  item_name: string
  category: string
  quantity: number
  unit: string
  image_url?: string | null
  expiration_date?: string | null // YYYY-MM-DD
}

export interface FridgeItem extends FridgeItemPayload {
  id: string
  user_id: string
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

export interface RecipePayload {
  title: string
  steps: string[]
  prep_minutes?: number | null
  meal_type?: string | null
  category?: string | null
  ingredients: RecipeIngredient[]
  image_url?: string | null
}

export interface Recipe extends RecipePayload {
  id: string
  user_id: string
  created_at: string
  updated_at: string
  can_make?: boolean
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
