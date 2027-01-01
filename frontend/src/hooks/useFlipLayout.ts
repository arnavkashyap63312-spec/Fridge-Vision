import { useLayoutEffect, useRef } from 'react'

/** Animate surviving cards smoothly without fighting in-flight animations or scroll strips. */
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

    // Cancel any running FLIP animations before measuring so coordinates stay accurate.
    for (const element of elements) {
      for (const anim of element.getAnimations()) {
        if ((anim as Animation & { id?: string }).id === 'fv-flip') {
          anim.cancel()
        }
      }
    }

    const hadPrevious = previousRects.current.size > 0

    for (const element of elements) {
      const key = element.dataset.layoutKey
      if (!key) continue
      const nextRect = element.getBoundingClientRect()
      const previousRect = previousRects.current.get(key)

      // Skip horizontal carousels so cards never fly across clipped overflow containers.
      const inScrollStrip = Boolean(element.closest('.overflow-x-auto'))

      if (!reducedMotion && !inScrollStrip) {
        if (previousRect) {
          const x = previousRect.left - nextRect.left
          const y = previousRect.top - nextRect.top
          const inRange = Math.abs(x) < 420 && Math.abs(y) < 420
          if (inRange && (Math.abs(x) > 1 || Math.abs(y) > 1)) {
            const anim = element.animate(
              [
                { transform: `translate3d(${x}px, ${y}px, 0)` },
                { transform: 'translate3d(0, 0, 0)' },
              ],
              { duration: 200, easing: 'cubic-bezier(0.25, 0.9, 0.3, 1)' }
            )
            ;(anim as Animation & { id?: string }).id = 'fv-flip'
          }
        } else if (hadPrevious) {
          // Gentle opacity-only entrance for newly revealed cards (no scale/position jump on iOS).
          const anim = element.animate(
            [{ opacity: 0 }, { opacity: 1 }],
            { duration: 160, easing: 'ease-out' }
          )
          ;(anim as Animation & { id?: string }).id = 'fv-flip'
        }
      }

      nextRects.set(key, nextRect)
    }

    previousRects.current = nextRects
  }, [revision])

  return containerRef
}
