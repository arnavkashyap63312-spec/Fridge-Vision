import { useCallback, useEffect, useRef, useState } from 'react'

const EXIT_MS = 180

/** Start a short visual exit immediately, then let the owner remove the surface. */
export function useAnimatedExit(onDismiss: () => void, isOpen = true) {
  const [closing, setClosing] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    if (isOpen) setClosing(false)
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [isOpen])

  const dismiss = useCallback(() => {
    if (closing) return
    setClosing(true)
    timer.current = window.setTimeout(onDismiss, EXIT_MS)
  }, [closing, onDismiss])

  return { closing, dismiss }
}
