import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useSoundEffects } from '../context/useSoundEffects'
import { INTRO_TIMELINE as T } from '../utils/introTimeline'
import {
  INTRO_GLYPHS,
  INTRO_VIEWBOX,
  STEM_COLORS,
  STEM_OPACITY,
  type FinalBranch,
} from './introArt'

function maskBounds(branch: FinalBranch) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const [x, y] of branch.points) {
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }
  const pad = branch.width + 10
  return {
    x: Math.floor(minX - pad),
    y: Math.floor(minY - pad),
    width: Math.ceil(maxX - minX + pad * 2),
    height: Math.ceil(maxY - minY + pad * 2),
  }
}

export default function IntroAnimation({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation()
  const { enabled, playSound, unlockAudio } = useSoundEffects()
  const [started, setStarted] = useState(!enabled)
  const onDoneRef = useRef(onDone)

  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  const begin = () => {
    unlockAudio()
    if (enabled) playSound('intro')
    setStarted(true)
  }

  useEffect(() => {
    if (!started) return
    const timer = window.setTimeout(() => onDoneRef.current(), T.doneMs)
    return () => window.clearTimeout(timer)
  }, [started])

  if (!started) {
    return (
      <div
        className="fv-intro-stage fixed inset-0 z-[100] isolate overflow-hidden text-ink"
        data-fv-intro="stage"
        role="dialog"
        aria-modal="true"
        aria-label={t('onboarding.appName')}
      >
        <div className="relative z-10 flex h-[100dvh] w-full items-center justify-center px-6">
          <button
            type="button"
            data-sound="none"
            data-fv-intro="tap"
            onClick={begin}
            className="fv-intro-tap inline-flex min-h-12 cursor-pointer items-center gap-2.5 rounded-full border border-line bg-surface/88 px-7 py-3 text-base font-medium text-navy shadow-[var(--shadow-card)] backdrop-blur-sm transition-colors hover:border-line-strong hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/35 focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            <span className="fv-intro-tap-dot h-2 w-2 rounded-full bg-forest" aria-hidden="true" />
            {t('intro.tapToOpen')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      className="fv-intro-stage fixed inset-0 z-[100] isolate overflow-hidden text-ink"
      data-fv-intro="stage"
      data-fv-intro-phase="growing"
      role="dialog"
      aria-modal="true"
      aria-label={t('onboarding.appName')}
    >
      <div className="relative z-10 flex h-[100dvh] w-full flex-col items-center justify-center px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-12 sm:px-6">
        <div className="fv-intro-scene relative">
          <div
            className="fv-intro-drop"
            style={
              {
                '--drop-delay': `${T.dropAt}s`,
                '--drop-duration': `${T.dropDuration}s`,
              } as CSSProperties
            }
          >
            <svg
              className="fv-intro-wordmark-svg"
              viewBox={INTRO_VIEWBOX}
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="fv-intro-olive-deep" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6D775F" stopOpacity="0.88" />
                  <stop offset="52%" stopColor="#89937B" stopOpacity="0.78" />
                  <stop offset="100%" stopColor="#AEB89E" stopOpacity="0.6" />
                </linearGradient>
                <linearGradient id="fv-intro-olive-sage" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#7C856E" stopOpacity="0.8" />
                  <stop offset="48%" stopColor="#9EA88E" stopOpacity="0.68" />
                  <stop offset="100%" stopColor="#C4CCB6" stopOpacity="0.52" />
                </linearGradient>
                <linearGradient id="fv-intro-olive-mist" x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="#8C957F" stopOpacity="0.66" />
                  <stop offset="55%" stopColor="#B3BCAA" stopOpacity="0.48" />
                  <stop offset="100%" stopColor="#D6DCCB" stopOpacity="0.34" />
                </linearGradient>

                {INTRO_GLYPHS.flatMap((glyph) =>
                  glyph.branches.map((branch) => {
                    const bounds = maskBounds(branch)
                    return (
                      <mask
                        key={`mask-${branch.id}`}
                        id={`fv-intro-mask-${branch.id}`}
                        maskUnits="userSpaceOnUse"
                        x={bounds.x}
                        y={bounds.y}
                        width={bounds.width}
                        height={bounds.height}
                      >
                        <path
                          className="fv-intro-branch-mask"
                          d={branch.d}
                          pathLength={1}
                          fill="none"
                          stroke="#fff"
                          strokeWidth={branch.width + 6}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          style={
                            {
                              '--branch-delay': `${branch.delay}s`,
                              '--branch-duration': `${branch.duration}s`,
                            } as CSSProperties
                          }
                        />
                      </mask>
                    )
                  }),
                )}
              </defs>

              {INTRO_GLYPHS.map((glyph) => (
                <g key={glyph.id} transform={`translate(${glyph.x} ${glyph.y})`}>
                  {glyph.branches.map((branch) => {
                    const color = STEM_COLORS[branch.tone]
                    const opacity = STEM_OPACITY[branch.tone]
                    return (
                      <g key={branch.id} mask={`url(#fv-intro-mask-${branch.id})`}>
                        <path d={branch.ribbon} fill={color} fillOpacity={opacity} />
                        <circle
                          cx={branch.start[0]}
                          cy={branch.start[1]}
                          r={branch.startRadius}
                          fill={color}
                          fillOpacity={opacity}
                        />
                        <circle
                          cx={branch.end[0]}
                          cy={branch.end[1]}
                          r={branch.endRadius}
                          fill={color}
                          fillOpacity={opacity}
                        />
                        <path
                          d={branch.d}
                          fill="none"
                          stroke="#E2E7D8"
                          strokeOpacity={branch.kind === 'stem' ? 0.26 : 0.2}
                          strokeWidth={Math.max(0.55, branch.width * 0.16)}
                          strokeLinecap="round"
                        />
                      </g>
                    )
                  })}

                  {glyph.leaves.map((leaf) => (
                    <g
                      key={leaf.id}
                      transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rotate}) scale(${leaf.scale})`}
                    >
                      <g
                        className="fv-intro-branch-leaf"
                        style={{ '--leaf-delay': `${leaf.delay}s` } as CSSProperties}
                      >
                        <path
                          d="M0 0C18 -18 50 -18 76 0C50 18 18 18 0 0Z"
                          fill={`url(#fv-intro-olive-${leaf.variant})`}
                        />
                        <path
                          d="M2 0C26 -1 52 -1 72 0"
                          stroke="#E8ECE1"
                          strokeOpacity="0.48"
                          strokeWidth="1"
                          strokeLinecap="round"
                        />
                      </g>
                    </g>
                  ))}

                  {glyph.buds.map((bud, index) => (
                    <g
                      key={`bud-${index}`}
                      className="fv-intro-branch-bud"
                      style={{ '--bud-delay': `${bud.delay}s` } as CSSProperties}
                    >
                      <circle cx={bud.cx} cy={bud.cy} r={bud.r} fill="url(#fv-intro-olive-deep)" />
                      <circle
                        cx={bud.cx - bud.r * 0.3}
                        cy={bud.cy - bud.r * 0.35}
                        r={bud.r * 0.3}
                        fill="#EEF1E8"
                        fillOpacity="0.5"
                      />
                    </g>
                  ))}
                </g>
              ))}
            </svg>

            <p
              className="fv-intro-quote mx-auto max-w-xl px-2 text-center font-sans text-[15px] leading-relaxed text-muted sm:text-lg"
              style={{ '--quote-delay': `${T.quoteAt}s` } as CSSProperties}
            >
              {t('intro.quote')}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
