export const INTRO_PLAYED_SESSION_KEY = 'fv_intro_played_this_visit'

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function hasPlayedIntroThisVisit(): boolean {
  try {
    return sessionStorage.getItem(INTRO_PLAYED_SESSION_KEY) === 'true'
  } catch {
    return false
  }
}

export function markIntroPlayedThisVisit(): void {
  try {
    sessionStorage.setItem(INTRO_PLAYED_SESSION_KEY, 'true')
  } catch {
    // Storage can be unavailable in private browsing; the intro still plays once.
  }
}
