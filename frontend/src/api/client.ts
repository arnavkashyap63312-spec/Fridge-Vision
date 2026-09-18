import type { FridgeItem, FridgeItemPayload, ScanType } from './types'

const BASE = `${import.meta.env.VITE_API_URL ?? ''}/api/v1`

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, init)
  } catch {
    throw new Error('Cannot reach API. Is the backend running?')
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.detail ?? `${res.status} ${res.statusText}`)
  }
  return res.json()
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export const listItems = () => request<FridgeItem[]>('/fridge-items')

export const addItem = (payload: FridgeItemPayload) =>
  request<FridgeItem>('/fridge-items', json('POST', payload))

export const updateItem = (id: string, payload: FridgeItemPayload) =>
  request<FridgeItem>(`/fridge-items/${id}`, json('PUT', payload))

export const consumeItem = (id: string) =>
  request<{ message: string }>(`/fridge-items/${id}`, { method: 'DELETE' })

export function uploadScan(scanType: ScanType, file: File) {
  const form = new FormData()
  form.append('scan_type', scanType)
  form.append('file', file)
  return request<FridgeItem[]>('/scans', { method: 'POST', body: form })
}
