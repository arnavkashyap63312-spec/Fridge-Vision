import type { FridgeItem } from '../api/types'

/**
 * Single source of truth for expiration buckets, labels, and color styling.
 * Used identically across Inventory, Item rows, Filter chips, and Settings.
 */
export type ExpirationBucket = 'expired' | 'soon' | 'mid' | 'fresh' | 'none'

export interface ExpirationBucketMeta {
  key: ExpirationBucket
  label: string
  shortLabel: string
  description: string
  dotClass: string
  badgeClass: string
  chipClass: string
  chipActiveClass: string
  legendClass: string
}

export const EXPIRATION_BUCKETS: Record<ExpirationBucket, ExpirationBucketMeta> = {
  expired: {
    key: 'expired',
    label: 'Expired',
    shortLabel: 'Expired',
    description: 'Past expiration date (urgent)',
    dotClass: 'bg-urgent',
    badgeClass: 'bg-urgent-soft text-urgent-soft-ink border-urgent-border',
    chipClass: 'bg-surface text-ink border-line hover:border-urgent-border hover:bg-urgent-soft/50',
    chipActiveClass: 'bg-urgent-soft text-urgent-soft-ink border-urgent ring-1 ring-urgent',
    legendClass: 'bg-urgent-soft text-urgent-soft-ink border-urgent-border',
  },
  soon: {
    key: 'soon',
    label: '10 days or less',
    shortLabel: '≤ 10 days',
    description: 'Expires in 0–10 days (urgent)',
    dotClass: 'bg-urgent',
    badgeClass: 'bg-urgent-soft text-urgent-soft-ink border-urgent-border',
    chipClass: 'bg-surface text-ink border-line hover:border-urgent-border hover:bg-urgent-soft/50',
    chipActiveClass: 'bg-urgent-soft text-urgent-soft-ink border-urgent ring-1 ring-urgent',
    legendClass: 'bg-urgent-soft text-urgent-soft-ink border-urgent-border',
  },
  mid: {
    key: 'mid',
    label: '11–20 days',
    shortLabel: '11–20 days',
    description: 'Expires in 11–20 days (orange)',
    dotClass: 'bg-primary',
    badgeClass: 'bg-primary-soft text-primary-soft-ink border-primary-border',
    chipClass: 'bg-surface text-ink border-line hover:border-primary-border hover:bg-primary-soft/50',
    chipActiveClass: 'bg-primary-soft text-primary-soft-ink border-primary ring-1 ring-primary',
    legendClass: 'bg-primary-soft text-primary-soft-ink border-primary-border',
  },
  fresh: {
    key: 'fresh',
    label: 'Over 20 days',
    shortLabel: '> 20 days',
    description: 'Expires in more than 20 days (green)',
    dotClass: 'bg-forest',
    badgeClass: 'bg-forest-soft text-forest-soft-ink border-forest-border',
    chipClass: 'bg-surface text-ink border-line hover:border-forest-border hover:bg-forest-soft/50',
    chipActiveClass: 'bg-forest-soft text-forest-soft-ink border-forest ring-1 ring-forest',
    legendClass: 'bg-forest-soft text-forest-soft-ink border-forest-border',
  },
  none: {
    key: 'none',
    label: 'No date',
    shortLabel: 'No date',
    description: 'No expiration date recorded (grey)',
    dotClass: 'bg-muted',
    badgeClass: 'bg-neutral-soft text-neutral-soft-ink border-neutral-border',
    chipClass: 'bg-surface text-ink border-line hover:border-line-strong hover:bg-neutral-soft',
    chipActiveClass: 'bg-neutral-soft text-ink border-muted ring-1 ring-muted',
    legendClass: 'bg-neutral-soft text-neutral-soft-ink border-neutral-border',
  },
}

export const EXPIRATION_BUCKET_ORDER: ExpirationBucket[] = [
  'expired',
  'soon',
  'mid',
  'fresh',
  'none',
]

export function getDaysRemaining(dateStr?: string | null): number | null {
  if (!dateStr) return null
  const parts = dateStr.trim().split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null
  const [year, month, day] = parts
  const expDate = new Date(year, month - 1, day)
  if (
    expDate.getFullYear() !== year ||
    expDate.getMonth() !== month - 1 ||
    expDate.getDate() !== day
  ) {
    return null
  }
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

export function getExpirationBucket(item: Pick<FridgeItem, 'expiration_date'>): ExpirationBucket {
  const diffDays = getDaysRemaining(item.expiration_date)
  if (diffDays === null) return 'none'
  if (diffDays < 0) return 'expired'
  if (diffDays <= 10) return 'soon'
  if (diffDays <= 20) return 'mid'
  return 'fresh'
}

export function formatExpirationBadge(dateStr?: string | null): {
  label: string
  bucket: ExpirationBucket
  fullDate: string | null
} {
  const days = getDaysRemaining(dateStr)
  if (days === null || !dateStr) {
    return { label: 'No date', bucket: 'none', fullDate: null }
  }
  if (days < 0) {
    const past = Math.abs(days)
    return {
      label: `Expired ${past}d ago`,
      bucket: 'expired',
      fullDate: dateStr,
    }
  }
  if (days === 0) {
    return { label: 'Expires today', bucket: 'soon', fullDate: dateStr }
  }
  if (days === 1) {
    return { label: '1 day left', bucket: 'soon', fullDate: dateStr }
  }
  if (days <= 10) {
    return { label: `${days} days left`, bucket: 'soon', fullDate: dateStr }
  }
  if (days <= 20) {
    return { label: `${days} days left`, bucket: 'mid', fullDate: dateStr }
  }
  return { label: `${days} days left`, bucket: 'fresh', fullDate: dateStr }
}

export type SortOption = 'expiration' | 'name' | 'category' | 'date_added'

export function sortItems(items: FridgeItem[], sortBy: SortOption): FridgeItem[] {
  return [...items].sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.item_name.localeCompare(b.item_name)
      case 'category': {
        const cmp = (a.category || 'Other').localeCompare(b.category || 'Other')
        return cmp !== 0 ? cmp : a.item_name.localeCompare(b.item_name)
      }
      case 'date_added':
        return (b.created_at || '').localeCompare(a.created_at || '')
      case 'expiration':
      default: {
        const da = getDaysRemaining(a.expiration_date)
        const db = getDaysRemaining(b.expiration_date)
        if (da === null && db === null) return a.item_name.localeCompare(b.item_name)
        if (da === null) return 1
        if (db === null) return -1
        if (da !== db) return da - db
        return a.item_name.localeCompare(b.item_name)
      }
    }
  })
}
