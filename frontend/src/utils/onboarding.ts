export const ONBOARDING_STORAGE_KEY = 'fv_onboarding_completed'

export function hasCompletedOnboarding(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export function markOnboardingCompleted(): void {
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true')
  } catch {
    // Storage can be unavailable in private browsing; onboarding still closes.
  }
}
