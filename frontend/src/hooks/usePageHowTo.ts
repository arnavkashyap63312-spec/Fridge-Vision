import { useCallback, useEffect, useState } from 'react'
import { hasOpenTourOrDialog, hasSeenHowTo } from '../utils/howTo'
import { hasCompletedOnboarding } from '../utils/onboarding'

export function usePageHowTo(storageKey: string) {
  const [showHowTo, setShowHowTo] = useState(false)

  useEffect(() => {
    if (!hasCompletedOnboarding() || hasSeenHowTo(storageKey)) return
    if (hasOpenTourOrDialog()) return
    const timer = window.setTimeout(() => {
      if (!hasOpenTourOrDialog()) setShowHowTo(true)
    }, 220)
    return () => window.clearTimeout(timer)
  }, [storageKey])

  const openHowTo = useCallback(() => {
    if (!hasOpenTourOrDialog()) setShowHowTo(true)
  }, [])

  const closeHowTo = useCallback(() => {
    setShowHowTo(false)
  }, [])

  return { showHowTo, openHowTo, closeHowTo }
}
