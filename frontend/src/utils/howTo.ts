export const SCAN_HOWTO_STORAGE_KEY = 'fv_scan_howto_seen'
export const INVENTORY_HOWTO_STORAGE_KEY = 'fv_inventory_howto_seen'
export const ESTIMATE_HOWTO_STORAGE_KEY = 'fv_estimate_howto_seen'
export const ADD_HOWTO_STORAGE_KEY = 'fv_add_howto_seen'
export const CONSUME_HOWTO_STORAGE_KEY = 'fv_consume_howto_seen'
export const RECIPES_HOWTO_STORAGE_KEY = 'fv_recipes_howto_seen'
export const SETTINGS_HOWTO_STORAGE_KEY = 'fv_settings_howto_seen'

export const ALL_HOWTO_STORAGE_KEYS = [
  SCAN_HOWTO_STORAGE_KEY,
  INVENTORY_HOWTO_STORAGE_KEY,
  ESTIMATE_HOWTO_STORAGE_KEY,
  ADD_HOWTO_STORAGE_KEY,
  CONSUME_HOWTO_STORAGE_KEY,
  RECIPES_HOWTO_STORAGE_KEY,
  SETTINGS_HOWTO_STORAGE_KEY,
]

export const HOWTOS_SKIPPED_ALL_KEY = 'fv_howtos_skipped_all'
export const GUIDED_TOUR_SELECTOR = '[data-guided-tour]'

export function hasSeenHowTo(storageKey: string): boolean {
  try {
    return (
      localStorage.getItem(HOWTOS_SKIPPED_ALL_KEY) === 'true' ||
      localStorage.getItem(storageKey) === 'true'
    )
  } catch {
    return false
  }
}

export function markHowToSeen(storageKey: string): void {
  try {
    localStorage.setItem(storageKey, 'true')
  } catch {
    // Storage can be unavailable in private browsing; the how-to still closes.
  }
}

export function skipAllHowTos(): void {
  try {
    for (const key of ALL_HOWTO_STORAGE_KEYS) {
      localStorage.setItem(key, 'true')
    }
    localStorage.setItem(HOWTOS_SKIPPED_ALL_KEY, 'true')
  } catch {
    // Storage can be unavailable in private browsing; the how-to still closes.
  }
}

export function resetAllHowTos(): void {
  try {
    for (const key of ALL_HOWTO_STORAGE_KEYS) {
      localStorage.removeItem(key)
    }
    localStorage.removeItem(HOWTOS_SKIPPED_ALL_KEY)
  } catch {
    // Storage can be unavailable in private browsing; resetting is best-effort.
  }
}

export function hasOpenTourOrDialog(): boolean {
  if (typeof document === 'undefined') return false
  return Boolean(
    document.querySelector(
      `${GUIDED_TOUR_SELECTOR}, dialog[open], [role="dialog"][aria-modal="true"]`,
    ),
  )
}
