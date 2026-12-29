import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useSoundEffects } from '../context/useSoundEffects'
import { INTRO_TIMELINE as T } from '../utils/introTimeline'
import { INTRO_STACKED, INTRO_WIDE, LEAF_PATH, LEAF_VEIN, type LeafVariant } from './introArt'

const STACKED_QUERY = '(max-aspect-ratio: 1/1)'
const LEAF_STOPS: Record<LeafVariant, [number, number]> = {
  deep: [0.95, 0.68],
  sage: [0.8, 0.52],
  mist: [0.62, 0.38],
}

/** Tall screens get "Fridge" and "Vision" on two lines so the letters stay large. */
function useStackedLayout() {
  const [stacked, setStacked] = useState(() => window.matchMedia(STACKED_QUERY).matches)
  useEffect(() => {
    const media = window.matchMedia(STACKED_QUERY)
    const onChange = () => setStacked(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return stacked
}

export default function IntroAnimation({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation()
  const { playSoundIfAllowed } = useSoundEffects()
  const stacked = useStackedLayout()
  const art = stacked ? INTRO_STACKED : INTRO_WIDE
  const onDoneRef = useRef(onDone)
  const soundRequested = useRef(false)

  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    // Browsers may block audio before the first click; the intro then plays silently.
    if (!soundRequested.current) {
      soundRequested.current = true
      playSoundIfAllowed('intro')
    }
    const timer = window.setTimeout(() => onDoneRef.current(), T.doneMs)
    return () => window.clearTimeout(timer)
  }, [playSoundIfAllowed])

  return (
    <div
      className="fv-intro-stage fixed inset-0 z-[100] isolate overflow-hidden"
      data-fv-intro="stage"
      role="dialog"
      aria-modal="true"
      aria-label={`${t('onboarding.appName')}. ${t('intro.quote')}`}
    >
      <div className="flex h-[100dvh] w-full items-center justify-center px-3 sm:px-6">
        <div
          className="fv-intro-drop flex w-full flex-col items-center"
          style={{ '--drop-delay': `${T.dropAt}s`, '--drop-duration': `${T.dropDuration}s` } as CSSProperties}
        >
          <svg
            className={stacked ? 'fv-intro-art fv-intro-art-stacked' : 'fv-intro-art'}
            viewBox={art.viewBox}
            fill="none"
            aria-hidden="true"
          >
            <defs>
              {(Object.keys(LEAF_STOPS) as LeafVariant[]).map((variant) => (
                <linearGradient key={variant} id={`fv-intro-leaf-${variant}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" style={{ stopColor: 'var(--fv-leaf-base)' }} stopOpacity={LEAF_STOPS[variant][0]} />
                  <stop offset="100%" style={{ stopColor: 'var(--fv-leaf-tip)' }} stopOpacity={LEAF_STOPS[variant][1]} />
                </linearGradient>
              ))}
              {art.strokes.map((stroke) => (
                <mask key={stroke.id} id={`fv-intro-mask-${stroke.id}`} maskUnits="userSpaceOnUse" {...stroke.bounds}>
                  <path
                    className="fv-intro-grow"
                    d={stroke.d}
                    pathLength={1}
                    stroke="#fff"
                    strokeWidth={stroke.width + 8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ '--delay': `${stroke.delay}s`, '--duration': `${stroke.duration}s` } as CSSProperties}
                  />
                </mask>
              ))}
            </defs>

            {art.strokes.map((stroke) => (
              <g key={stroke.id} mask={`url(#fv-intro-mask-${stroke.id})`}>
                <g style={{ fill: stroke.kind === 'letter' ? 'var(--fv-vine)' : 'var(--fv-bough)' }}>
                  <path d={stroke.body} />
                  <circle cx={stroke.start[0]} cy={stroke.start[1]} r={stroke.startRadius} />
                  <circle cx={stroke.end[0]} cy={stroke.end[1]} r={stroke.endRadius} />
                </g>
                <path
                  d={stroke.d}
                  stroke="#E2E7D8"
                  strokeOpacity="0.28"
                  strokeWidth={stroke.width * 0.16}
                  strokeLinecap="round"
                />
              </g>
            ))}

            {art.leaves.map((leaf) => (
              <g key={leaf.id} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rotate}) scale(${leaf.scale})`}>
                <g className="fv-intro-leaf" style={{ '--delay': `${leaf.delay}s` } as CSSProperties}>
                  <path d={LEAF_PATH} fill={`url(#fv-intro-leaf-${leaf.variant})`} />
                  <path d={LEAF_VEIN} stroke="#E8ECE1" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
                </g>
              </g>
            ))}

            {art.olives.map((olive) => (
              <g key={olive.id} className="fv-intro-olive" style={{ '--delay': `${olive.delay}s` } as CSSProperties}>
                <circle cx={olive.x} cy={olive.y} r={olive.r} style={{ fill: 'var(--fv-bough)' }} />
                <circle cx={olive.x - 1.4} cy={olive.y - 1.6} r={olive.r * 0.28} fill="#EEF1E8" fillOpacity="0.65" />
              </g>
            ))}
          </svg>

          <p
            className="fv-intro-quote max-w-2xl px-4 text-center font-display text-[19px] leading-snug text-navy sm:text-[26px] dark:text-ink"
            style={{ '--delay': `${T.quoteAt}s` } as CSSProperties}
          >
            {t('intro.quote')}
          </p>
        </div>
      </div>
    </div>
  )
}
