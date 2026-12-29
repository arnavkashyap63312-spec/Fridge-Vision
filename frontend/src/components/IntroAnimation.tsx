import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Volume2 } from 'lucide-react'
import { useSoundEffects } from '../context/useSoundEffects'
import { INTRO_TIMELINE as T } from '../utils/introTimeline'
import { INTRO_STACKED, INTRO_WIDE, LEAF_PATH, LEAF_VEIN, type LeafVariant, type Plant } from './introArt'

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

function PlantArt({ plant }: { plant: Plant }) {
  return (
    <>
      {plant.strokes.map((stroke) => (
        <g key={stroke.id} mask={`url(#fv-intro-mask-${stroke.id})`}>
          <g style={{ fill: stroke.kind === 'letter' ? 'var(--fv-vine)' : 'var(--fv-bough)' }}>
            <path d={stroke.body} />
            <circle cx={stroke.start[0]} cy={stroke.start[1]} r={stroke.startRadius} />
            <circle cx={stroke.end[0]} cy={stroke.end[1]} r={stroke.endRadius} />
          </g>
          <path d={stroke.d} stroke="#E2E7D8" strokeOpacity="0.26" strokeWidth={stroke.width * 0.14} strokeLinecap="round" />
        </g>
      ))}
      {plant.leaves.map((leaf) => (
        <g key={leaf.id} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rotate}) scale(${leaf.scale})`}>
          <g className="fv-intro-leaf" style={{ '--delay': `${leaf.delay}s` } as CSSProperties}>
            <path d={LEAF_PATH} fill={`url(#fv-intro-leaf-${leaf.variant})`} />
            <path d={LEAF_VEIN} stroke="#E8ECE1" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        </g>
      ))}
      {plant.olives.map((olive) => (
        <g key={olive.id} className="fv-intro-olive" style={{ '--delay': `${olive.delay}s` } as CSSProperties}>
          <circle cx={olive.x} cy={olive.y} r={olive.r} style={{ fill: 'var(--fv-bough)' }} />
          <circle cx={olive.x - 1.4} cy={olive.y - 1.6} r={olive.r * 0.28} fill="#EEF1E8" fillOpacity="0.65" />
        </g>
      ))}
    </>
  )
}

export default function IntroAnimation({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation()
  const { enabled, playSoundIfAllowed, stopSounds } = useSoundEffects()
  const stacked = useStackedLayout()
  const art = stacked ? INTRO_STACKED : INTRO_WIDE
  const onDoneRef = useRef(onDone)
  const treeRef = useRef<HTMLDivElement>(null)
  const branchRef = useRef<SVGGElement>(null)

  // How far the branch and then the tree fall to reach the bottom of the screen.
  useLayoutEffect(() => {
    const tree = treeRef.current
    const branch = branchRef.current
    if (!tree || !branch) return
    tree.style.setProperty('--land', `${Math.max(0, window.innerHeight - tree.offsetTop - tree.offsetHeight)}px`)
    const matrix = branch.ownerSVGElement?.getScreenCTM()
    if (!matrix) return
    const box = branch.getBBox()
    const bottom = matrix.f + (box.y + box.height) * matrix.d
    // Values on SVG elements are in drawing units, so convert from screen pixels.
    branch.style.setProperty('--land', `${Math.max(0, (window.innerHeight - bottom) / matrix.d - 24)}px`)
  }, [stacked])

  const [soundBlocked, setSoundBlocked] = useState(false)
  const startedAt = useRef(0)
  const soundStarted = useRef(false)

  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    if (!startedAt.current) startedAt.current = performance.now()
    let active = true
    // Browsers may block audio before the first click. In that case any click or
    // key press during the intro joins the sound at the matching moment.
    const trySound = () => {
      if (!enabled || soundStarted.current || document.hidden) return
      const elapsed = (performance.now() - startedAt.current) / 1000
      // The last argument stops two quick events from both starting the sound.
      const claim = () => !soundStarted.current && (soundStarted.current = true)
      void playSoundIfAllowed('intro', elapsed < 0.15 ? 0 : elapsed, claim).then(() => {
        if (active) setSoundBlocked(!soundStarted.current)
      })
    }
    // Deferred so React's development double-mount cannot start the sound twice.
    const first = window.setTimeout(trySound, 0)
    const hint = window.setTimeout(() => {
      if (active && enabled && !soundStarted.current) setSoundBlocked(true)
    }, 400)
    window.addEventListener('pointerdown', trySound)
    window.addEventListener('pointerup', trySound)
    window.addEventListener('click', trySound)
    window.addEventListener('keydown', trySound)
    // Leaving the tab ends the intro sound, so it can never carry on elsewhere.
    const onVisibility = () => {
      if (document.hidden) stopSounds()
    }
    document.addEventListener('visibilitychange', onVisibility)
    const timer = window.setTimeout(() => onDoneRef.current(), T.doneMs)
    return () => {
      active = false
      window.clearTimeout(first)
      window.clearTimeout(hint)
      window.clearTimeout(timer)
      window.removeEventListener('pointerdown', trySound)
      window.removeEventListener('pointerup', trySound)
      window.removeEventListener('click', trySound)
      window.removeEventListener('keydown', trySound)
      document.removeEventListener('visibilitychange', onVisibility)
      // Nothing from the intro may be left waiting once it is over.
      stopSounds()
    }
  }, [enabled, playSoundIfAllowed, stopSounds])

  return (
    <div
      className="fv-intro-stage fixed inset-0 z-[100] isolate overflow-hidden"
      data-fv-intro="stage"
      role="dialog"
      aria-modal="true"
      aria-label={`${t('onboarding.appName')}. ${t('intro.quote')}`}
    >
      <div className="relative flex h-[100dvh] w-full items-center justify-center px-3 sm:px-6">
        <div
          className="flex w-full flex-col items-center"
          style={{ '--drop-delay': `${T.dropAt}s`, '--branch-fall': `${T.branchFall}s`, '--tree-at': `${T.treeAt}s`, '--tree-duration': `${T.treeDuration}s` } as CSSProperties}
        >
          <div ref={treeRef} className="fv-intro-fall flex w-full justify-center">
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
              {[...art.tree.strokes, ...art.branch.strokes].map((stroke) => (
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

            <g>
              <PlantArt plant={art.tree} />
            </g>
            <g ref={branchRef} className="fv-intro-branch">
              <PlantArt plant={art.branch} />
            </g>
          </svg>
          </div>

          <div className="fv-intro-drop">
          <p
            className="fv-intro-quote max-w-2xl px-4 text-center font-display text-[19px] leading-snug text-navy sm:text-[26px] dark:text-ink"
            style={{ '--delay': `${T.quoteAt}s` } as CSSProperties}
          >
            {t('intro.quote')}
          </p>
          </div>
        </div>
      </div>
      {soundBlocked && (
        <span className="absolute bottom-5 right-5 text-muted opacity-70" aria-hidden="true">
          <Volume2 size={22} />
        </span>
      )}
    </div>
  )
}
