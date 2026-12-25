import { useLayoutEffect, useRef } from 'react'

/** Animate surviving cards between their old and new grid positions without delaying state updates. */
export function useFlipLayout<T extends HTMLElement>(revision: string) {
  const containerRef = useRef<T | null>(null)
  const previousRects = useRef(new Map<string, DOMRect>())

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return

    const elements = Array.from(
      container.querySelectorAll<HTMLElement>('[data-layout-key]')
    )
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const nextRects = new Map<string, DOMRect>()

    for (const element of elements) {
      const key = element.dataset.layoutKey
      if (!key) continue
      const nextRect = element.getBoundingClientRect()
      const previousRect = previousRects.current.get(key)

      if (previousRect && !reducedMotion) {
        const x = previousRect.left - nextRect.left
        const y = previousRect.top - nextRect.top
        if (Math.abs(x) > 0.5 || Math.abs(y) > 0.5) {
          element.animate(
            [
              { transform: `translate(${x}px, ${y}px)` },
              { transform: 'translate(0, 0)' },
            ],
            { duration: 220, easing: 'cubic-bezier(0.2, 0.72, 0.24, 1)' }
          )
        }
      } else if (!previousRect && previousRects.current.size > 0 && !reducedMotion) {
        element.animate(
          [
            { opacity: 0, transform: 'translateY(5px) scale(0.985)' },
            { opacity: 1, transform: 'translateY(0) scale(1)' },
          ],
          { duration: 190, easing: 'cubic-bezier(0.2, 0.72, 0.24, 1)' }
        )
      }

      nextRects.set(key, nextRect)
    }

    previousRects.current = nextRects
  }, [revision])

  return containerRef
}
