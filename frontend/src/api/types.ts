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
