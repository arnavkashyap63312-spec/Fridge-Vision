import i18n from '../i18n'
import { SERVER_REACHABLE_EVENT, SERVER_UNREACHABLE_EVENT } from '../utils/connectivity'
import type {
  ConsumeCalculateRequest,
  ConsumeCalculateResponse,
  ConsumeConfirmResponse,
  ConsumeConfirmUpdate,
  ConsumeDishEstimateResponse,
  ConsumePreviewResponse,
  ConsumeUndoResponse,
  ConsumeUndoSnapshot,
  EstimateApplyItem,
  EstimateApplyResponse,
  EstimatePreviewItem,
  EstimatePreviewResponse,
  FridgeItem,
  FridgeItemPayload,
  ItemDeleteResponse,
  Recipe,
  RecipeCookResponse,
  RecipeCookUpdate,
  RecipeIngredient,
  IngredientCheckResponse,
  RecipeConflictsResponse,
  RecipeGenerateRequest,
  RecipeGenerateResponse,
  RecipePayload,
  RecipePhotoSearchResponse,
  ScanPreviewResponse,
  ScanType,
  SpoilageAction,
  SpoilageActionResponse,
  SpoilageUndoResponse,
  SpoilageUndoSnapshot,
} from './types'

const BASE = `${import.meta.env.VITE_API_URL ?? ''}/api/v1`
const REQUEST_TIMEOUT_MS = 100_000
const SUPPORTED_LANGUAGE_CODES = ['en', 'es', 'fr', 'hi', 'zh'] as const

export function currentLanguage(): string {
  const raw = (i18n.language || 'en').toLowerCase()
  const base = raw.split(/[-_]/)[0]
  return (SUPPORTED_LANGUAGE_CODES as readonly string[]).includes(base) ? base : 'en'
}

function demoModeEnabled() {
  return import.meta.env.DEV && new URLSearchParams(window.location.search).has('tourDemo')
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (demoModeEnabled()) {
    const { tourDemoResponse } = await import('./tourDemo')
    const demo = tourDemoResponse(path)
    if (demo !== undefined) return demo as T
    throw new Error(i18n.t('apiUi.demoReadOnly'))
  }
  let res: Response
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  const headers = new Headers(init?.headers)
  headers.set('X-Language', currentLanguage())
  try {
    res = await fetch(`${BASE}${path}`, { ...init, headers, signal: controller.signal })
    window.dispatchEvent(new Event(SERVER_REACHABLE_EVENT))
  } catch (err) {
    window.dispatchEvent(new Event(SERVER_UNREACHABLE_EVENT))
    if ((err as { name?: string })?.name === 'AbortError') {
      throw new Error(i18n.t('apiUi.timeout'))
    }
    throw new Error(i18n.t('apiUi.unreachable'))
  } finally {
    window.clearTimeout(timeoutId)
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    const error = new Error(body?.detail ?? `${res.status} ${res.statusText}`) as Error & {
      status?: number
    }
    error.status = res.status
    throw error
  }
  return res.json()
}

export interface AiErrorCopy {
  message: string
  /** True when the request was refused for quota/rate-limit (retry later). */
  quota: boolean
  /** True when the AI was busy/timeout (retry shortly). */
  busy: boolean
}

/**
 * Normalize a failed AI call into copy that distinguishes "busy / retry soon"
 * from "quota / retry later". The backend already returns a user-safe message
 * per failure reason; this mirrors that on the client using the HTTP status so
 * the UI can classify and (optionally) disable retry.
 */
export function aiErrorCopy(err: unknown): AiErrorCopy {
  const e = err as Error & { status?: number }
  const status = e?.status
  const raw = e?.message ?? ''
  if (status === 429 || /limit has been reached|\bquota\b|resource_exhausted/i.test(raw)) {
    return {
      message: i18n.t('apiUi.aiLimit'),
      quota: true,
      busy: false,
    }
  }
  if (status === 503 || status === 504 || /temporarily unavailable|took too long/i.test(raw)) {
    return {
      message: i18n.t('apiUi.aiBusy'),
      quota: false,
      busy: true,
    }
  }
  if (status === 502 || /service key|models are unavailable|couldn'?t process|couldn'?t complete/i.test(raw)) {
    return {
      message: i18n.t('apiUi.aiServiceProblem'),
      quota: false,
      busy: false,
    }
  }
  return {
    message: raw || i18n.t('apiUi.genericError'),
    quota: false,
    busy: false,
  }
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export const listItems = () => request<FridgeItem[]>('/fridge-items')

export const addItem = (payload: FridgeItemPayload) =>
  request<FridgeItem>('/fridge-items', json('POST', payload))

export const addItemsBulk = (payloads: FridgeItemPayload[]) =>
  request<FridgeItem[]>('/fridge-items/bulk', json('POST', payloads))

export const updateItem = (id: string, payload: FridgeItemPayload) =>
  request<FridgeItem>(`/fridge-items/${id}`, json('PUT', payload))

export const updatePackageSize = (
  id: string,
  package_size_quantity: number,
  package_size_unit: string,
) =>
  request<FridgeItem>(
    `/fridge-items/${id}/package-size`,
    json('PATCH', { package_size_quantity, package_size_unit }),
  )

export const consumeItem = (id: string) =>
  request<ItemDeleteResponse>(`/fridge-items/${id}`, { method: 'DELETE' })

export const undoDeleteItem = (id: string, snapshot: ConsumeUndoSnapshot) =>
  request<ItemDeleteResponse>(
    `/fridge-items/${id}/delete/undo`,
    json('POST', snapshot)
  )

export const applySpoilageAction = (id: string, action: SpoilageAction) =>
  request<SpoilageActionResponse>(
    `/fridge-items/${id}/check-actions`,
    json('POST', { action })
  )

export const undoSpoilageAction = (id: string, snapshot: SpoilageUndoSnapshot) =>
  request<SpoilageUndoResponse>(
    `/fridge-items/${id}/check-actions/undo`,
    json('POST', snapshot)
  )

export function previewScan(scanType: ScanType, file: File) {
  const form = new FormData()
  form.append('scan_type', scanType)
  form.append('file', file)
  return request<ScanPreviewResponse>('/scans/preview', { method: 'POST', body: form })
}

export function uploadScan(scanType: ScanType, file: File) {
  const form = new FormData()
  form.append('scan_type', scanType)
  form.append('file', file)
  return request<FridgeItem[]>('/scans', { method: 'POST', body: form })
}

export const listRecipes = () => request<Recipe[]>('/recipes')

export const getRecipe = (id: string) => request<Recipe>(`/recipes/${id}`)

export const createRecipe = (payload: RecipePayload) =>
  request<Recipe>('/recipes', json('POST', payload))

export const updateRecipe = (id: string, payload: RecipePayload) =>
  request<Recipe>(`/recipes/${id}`, json('PUT', payload))

export const setRecipeSaved = (id: string, is_saved: boolean) =>
  request<Recipe>(`/recipes/${id}/save`, json('PATCH', { is_saved }))

export const searchRecipePhotos = (id: string) =>
  request<RecipePhotoSearchResponse>(`/recipes/${id}/photo-options`)

export const selectRecipePhoto = (id: string, photoId: number) =>
  request<Recipe>(`/recipes/${id}/photo`, json('POST', { photo_id: photoId }))

export function uploadRecipePhoto(id: string, file: File) {
  const form = new FormData()
  form.append('file', file)
  return request<Recipe>(`/recipes/${id}/photo/upload`, { method: 'POST', body: form })
}

export const deleteRecipe = (id: string) =>
  request<{ message: string }>(`/recipes/${id}`, { method: 'DELETE' })

export const generateRecipes = (payload: RecipeGenerateRequest) =>
  request<RecipeGenerateResponse>(
    '/recipes/generate',
    json('POST', { ...payload, language: payload.language || currentLanguage() }),
  )

export const checkRecipeConflicts = (
  dietaryFilters: string[],
  customExclude: string[],
) =>
  request<RecipeConflictsResponse>('/recipes/conflicts', json('POST', {
    dietary_filters: dietaryFilters,
    custom_exclude: customExclude,
  }))

export const checkIngredients = (
  ingredients: RecipeIngredient[],
  dietaryFilters: string[],
  customExclude: string[],
) =>
  request<IngredientCheckResponse>('/recipes/check-ingredients', json('POST', {
    ingredients,
    dietary_filters: dietaryFilters,
    custom_exclude: customExclude,
  }))

export const cookRecipe = (id: string, updates: RecipeCookUpdate[]) =>
  request<RecipeCookResponse>(`/recipes/${id}/cook`, json('POST', { updates }))

export const previewConsume = (text: string, language?: string) =>
  request<ConsumePreviewResponse>(
    '/consume/preview',
    json('POST', { text, language: language || currentLanguage() }),
  )

export const calculateConsume = (payload: ConsumeCalculateRequest) =>
  request<ConsumeCalculateResponse>('/consume/calculate', json('POST', payload))

export const confirmConsume = (updates: ConsumeConfirmUpdate[]) =>
  request<ConsumeConfirmResponse>('/consume/confirm', json('POST', { updates }))

export const undoConsume = (snapshots: ConsumeUndoSnapshot[]) =>
  request<ConsumeUndoResponse>('/consume/undo', json('POST', { snapshots }))

export const estimateDish = (text: string, origin?: 'fridge' | 'elsewhere', language?: string) =>
  request<ConsumeDishEstimateResponse>(
    '/consume/estimate-dish',
    json('POST', { text, origin, language: language || currentLanguage() }),
  )

export const previewEstimates = (items: EstimatePreviewItem[]) =>
  request<EstimatePreviewResponse>('/fridge-items/estimate/preview', json('POST', { items }))

export const applyEstimates = (items: EstimateApplyItem[]) =>
  request<EstimateApplyResponse>('/fridge-items/estimate', json('POST', { items }))
