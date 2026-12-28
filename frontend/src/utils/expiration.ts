import type { FridgeItem } from '../api/types'
import i18n from '../i18n'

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

function bucketMeta(
  key: ExpirationBucket,
  styles: Omit<ExpirationBucketMeta, 'key' | 'label' | 'shortLabel' | 'description'>,
): ExpirationBucketMeta {
  return {
    key,
    get label() {
      return i18n.t(`expirationUi.buckets.${key}.label`)
    },
    get shortLabel() {
      return i18n.t(`expirationUi.buckets.${key}.shortLabel`)
    },
    get description() {
      return i18n.t(`expirationUi.buckets.${key}.description`)
    },
    ...styles,
  }
}

export const EXPIRATION_BUCKETS: Record<ExpirationBucket, ExpirationBucketMeta> = {
  expired: bucketMeta('expired', {
    dotClass: 'bg-urgent',
    badgeClass: 'bg-urgent-soft text-urgent-soft-ink border-urgent-border',
    chipClass: 'bg-surface text-ink border-line hover:border-urgent-border hover:bg-urgent-soft/50',
    chipActiveClass: 'bg-urgent-soft text-urgent-soft-ink border-urgent ring-1 ring-urgent',
    legendClass: 'bg-urgent-soft text-urgent-soft-ink border-urgent-border',
  }),
  soon: bucketMeta('soon', {
    dotClass: 'bg-soon',
    badgeClass: 'bg-soon-soft text-soon-soft-ink border-soon-border',
    chipClass: 'bg-surface text-ink border-line hover:border-soon-border hover:bg-soon-soft/60',
    chipActiveClass: 'bg-soon-soft text-soon-soft-ink border-soon ring-1 ring-soon',
    legendClass: 'bg-soon-soft text-soon-soft-ink border-soon-border',
  }),
  mid: bucketMeta('mid', {
    dotClass: 'bg-primary',
    badgeClass: 'bg-primary-soft text-primary-soft-ink border-primary-border',
    chipClass: 'bg-surface text-ink border-line hover:border-primary-border hover:bg-primary-soft/60',
    chipActiveClass: 'bg-primary-soft text-primary-soft-ink border-primary ring-1 ring-primary',
    legendClass: 'bg-primary-soft text-primary-soft-ink border-primary-border',
  }),
  fresh: bucketMeta('fresh', {
    dotClass: 'bg-forest',
    badgeClass: 'bg-forest-soft text-forest-soft-ink border-forest-border',
    chipClass: 'bg-surface text-ink border-line hover:border-forest-border hover:bg-forest-soft/50',
    chipActiveClass: 'bg-forest-soft text-forest-soft-ink border-forest ring-1 ring-forest',
    legendClass: 'bg-forest-soft text-forest-soft-ink border-forest-border',
  }),
  none: bucketMeta('none', {
    dotClass: 'bg-muted',
    badgeClass: 'bg-neutral-soft text-neutral-soft-ink border-neutral-border',
    chipClass: 'bg-surface text-ink border-line hover:border-line-strong hover:bg-neutral-soft',
    chipActiveClass: 'bg-neutral-soft text-ink border-muted ring-1 ring-muted',
    legendClass: 'bg-neutral-soft text-neutral-soft-ink border-neutral-border',
  }),
}

export const EXPIRATION_BUCKET_ORDER: ExpirationBucket[] = [
  'expired',
  'soon',
  'mid',
  'fresh',
  'none',
]

const pad2 = (value: number) => String(value).padStart(2, '0')

/** Local calendar date as YYYY-MM-DD (avoids UTC off-by-one dates). */
export function todayIsoDate(): string {
  const now = new Date()
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`
}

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
    return { label: i18n.t('expirationUi.badge.noDate'), bucket: 'none', fullDate: null }
  }
  if (days < 0) {
    const past = Math.abs(days)
    return {
      label: i18n.t('expirationUi.badge.expiredAgo', { days: past }),
      bucket: 'expired',
      fullDate: dateStr,
    }
  }
  if (days === 0) {
    return { label: i18n.t('expirationUi.badge.expiresToday'), bucket: 'soon', fullDate: dateStr }
  }
  if (days === 1) {
    return { label: i18n.t('expirationUi.badge.oneDayLeft'), bucket: 'soon', fullDate: dateStr }
  }
  if (days <= 10) {
    return {
      label: i18n.t('expirationUi.badge.daysLeft', { days }),
      bucket: 'soon',
      fullDate: dateStr,
    }
  }
  if (days <= 20) {
    return {
      label: i18n.t('expirationUi.badge.daysLeft', { days }),
      bucket: 'mid',
      fullDate: dateStr,
    }
  }
  return {
    label: i18n.t('expirationUi.badge.daysLeft', { days }),
    bucket: 'fresh',
    fullDate: dateStr,
  }
}

export function formatCompactFreshness(dateStr?: string | null): string {
  const days = getDaysRemaining(dateStr)
  if (days === null || !dateStr) return i18n.t('expirationUi.compact.noDate')
  if (days < 0) {
    return i18n.t('expirationUi.compact.expiredDays', { days: Math.abs(days) })
  }
  if (days === 0) return i18n.t('expirationUi.compact.today')
  if (days === 1) return i18n.t('expirationUi.compact.oneDayLeft')
  return i18n.t('expirationUi.compact.daysLeft', { days })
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
