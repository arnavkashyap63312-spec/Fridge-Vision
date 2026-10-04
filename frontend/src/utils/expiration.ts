import type { FridgeItem } from '../api/types'

export type ExpirationCategory = 'red' | 'yellow' | 'green' | 'none'

export function getDaysRemaining(dateStr?: string | null): number | null {
  if (!dateStr) return null
  const parts = dateStr.split('-').map(Number)
  if (parts.length !== 3 || parts.some(isNaN)) return null
  const [year, month, day] = parts
  const expDate = new Date(year, month - 1, day)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

export function getItemCategory(item: FridgeItem): ExpirationCategory {
  if (!item.expiration_date) return 'none'
  const diffDays = getDaysRemaining(item.expiration_date)
  if (diffDays === null) return 'none'
  if (diffDays <= 10) return 'red'
  if (diffDays <= 20) return 'yellow'
  return 'green'
}

export function formatExpiration(dateStr?: string | null): { text: string; category: ExpirationCategory } {
  if (!dateStr) {
    return { text: 'No expiration date', category: 'none' }
  }
  const days = getDaysRemaining(dateStr)
  if (days === null) {
    return { text: dateStr, category: 'none' }
  }
  if (days < 0) {
    const past = Math.abs(days)
    return { text: `Expired ${past} day${past === 1 ? '' : 's'} ago (${dateStr})`, category: 'red' }
  }
  if (days === 0) {
    return { text: `Expires today (${dateStr})`, category: 'red' }
  }
  if (days === 1) {
    return { text: `Expires tomorrow (${dateStr})`, category: 'red' }
  }
  if (days <= 10) {
    return { text: `Expires in ${days} days (${dateStr})`, category: 'red' }
  }
  if (days <= 20) {
    return { text: `Expires in ${days} days (${dateStr})`, category: 'yellow' }
  }
  return { text: `Expires in ${days} days (${dateStr})`, category: 'green' }
}

export function formatDaysShort(dateStr?: string | null): string {
  if (!dateStr) return 'No date'
  const days = getDaysRemaining(dateStr)
  if (days === null) return dateStr
  if (days < 0) return `${Math.abs(days)}d ago`
  if (days === 0) return 'today'
  return `${days}d left`
}

export function sortByExpiration(items: FridgeItem[]): FridgeItem[] {
  return [...items].sort((a, b) => {
    if (!a.expiration_date && !b.expiration_date) return a.item_name.localeCompare(b.item_name)
    if (!a.expiration_date) return 1
    if (!b.expiration_date) return -1
    return a.expiration_date.localeCompare(b.expiration_date)
  })
}
