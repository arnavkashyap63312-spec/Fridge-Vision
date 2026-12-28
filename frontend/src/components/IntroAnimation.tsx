import { useEffect, useRef, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import {
  BIRDS,
  BIRD_STYLES,
  GLYPHS,
  INTRO_DONE_MS,
  INTRO_VIEWBOX,
  LEAF_OFFSET,
  LEAF_STAGGER,
  STEM_COLORS,
  STEM_OPACITY,
  STEM_STAGGER,
  STEM_START,
  WORD_X,
  WORD_Y,
  type BirdSpec,
} from './introArt'

function Bird({ spec }: { spec: BirdSpec }) {
  const colors = BIRD_STYLES[spec.variant]

  return (
    <g transform={`translate(${spec.x} ${spec.y})`}>
      <g
        className="fv-intro-bird-flight"
        style={
          {
            '--bird-delay': spec.delay,
            '--bird-duration': spec.duration,
            '--from-x': spec.fromX,
            '--from-y': spec.fromY,
            '--from-r': spec.fromR,
            '--m1-x': spec.m1X,
            '--m1-y': spec.m1Y,
            '--m1-r': spec.m1R,
            '--m2-x': spec.m2X,
            '--m2-y': spec.m2Y,
            '--m2-r': spec.m2R,
            '--lift-x': spec.liftX,
            '--lift-y': spec.liftY,
            '--lift-r': spec.liftR,
            '--m3-x': spec.m3X,
            '--m3-y': spec.m3Y,
            '--m3-r': spec.m3R,
            '--to-x': spec.toX,
            '--to-y': spec.toY,
            '--to-r': spec.toR,
          } as CSSProperties
        }
      >
        <g transform={`scale(${spec.scaleX} ${spec.scaleY})`}>
          {/* tail feathers */}
          <path
            d="M-18 -33 C-31 -41 -42 -38 -36 -31 C-43 -26 -37 -20 -19 -25 Z"
            fill={colors.wing}
            stroke="rgba(46,51,42,0.24)"
            strokeWidth="1"
            strokeLinejoin="round"
          />

          {/* far wing, tucked behind the body and hinged at the shoulder */}
          <g transform="translate(-7 -35)">
            <g className="fv-intro-bird-wing">
              <path
                d="M0 0 C-11 -12 -29 -29 -48 -35 C-57 -38 -62 -32 -55 -25 C-41 -11 -21 -3 0 0 Z"
                fill={colors.wingDark}
                stroke="rgba(46,51,42,0.2)"
                strokeWidth="1"
                strokeLinejoin="round"
              />
            </g>
          </g>

          {/* legs and small feet */}
          <path
            d="M-6 -18 L-6 -3 M-6 -3 l-5 3 M-6 -3 l5 3 M7 -18 L7 -2 M7 -2 l-5 3 M7 -2 l5 3"
            fill="none"
            stroke="#B98874"
            strokeWidth="1.9"
            strokeLinecap="round"
          />

          {/* soft rounded body */}
          <ellipse
            cx="0"
            cy="-31"
            rx="23"
            ry="17"
            fill={colors.body}
            stroke="rgba(46,51,42,0.24)"
            strokeWidth="1.3"
          />
          <ellipse cx="4" cy="-28" rx="14" ry="11" fill={colors.belly} opacity="0.88" />

          {/* head */}
          <g transform="translate(15 -45)">
            <g className="fv-intro-bird-head">
              <path
                d="M-1 -12 C-3 -19 2 -21 4 -13"
                fill="none"
                stroke={colors.wing}
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle
                cx="0"
                cy="0"
                r="12.5"
                fill={colors.body}
                stroke="rgba(46,51,42,0.24)"
                strokeWidth="1.3"
              />
              <circle cx="5" cy="-2.5" r="2.2" fill="#2B3027" />
              <circle cx="5.7" cy="-3.2" r="0.7" fill="#F8F4EA" />
              <path
                d="M11 -1 L21 2 L11 6 Z"
                fill="#D9A45D"
                stroke="#B6854A"
                strokeWidth="0.8"
                strokeLinejoin="round"
              />
              <ellipse cx="6" cy="4" rx="2.6" ry="1.8" fill="var(--blush)" opacity="0.5" />
            </g>
          </g>

          {/* near wing, hinged at the shoulder */}
          <g transform="translate(-1 -38)">
            <g className="fv-intro-bird-wing">
              <path
                d="M0 0 C-11 -12 -29 -29 -48 -35 C-57 -38 -62 -32 -55 -25 C-41 -11 -21 -3 0 0 Z"
                fill={colors.wing}
                stroke="rgba(46,51,42,0.24)"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
              <path
                d="M-6 -5 C-19 -15 -34 -25 -49 -30"
                fill="none"
                stroke="rgba(46,51,42,0.28)"
                strokeWidth="0.85"
                strokeLinecap="round"
              />
              <path
                d="M-6 -2 C-18 -8 -31 -14 -43 -16"
                fill="none"
                stroke="rgba(46,51,42,0.24)"
                strokeWidth="0.75"
                strokeLinecap="round"
              />
            </g>
          </g>
        </g>
      </g>
    </g>
  )
}

export default function IntroAnimation({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation()
  const onDoneRef = useRef(onDone)

  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    const doneTimer = window.setTimeout(() => onDoneRef.current(), INTRO_DONE_MS)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDoneRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(doneTimer)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  return (
    <div
      className="fv-intro-stage fixed inset-0 z-[100] isolate overflow-hidden text-ink"
      data-fv-intro="stage"
      role="dialog"
      aria-modal="true"
      aria-label={t('onboarding.appName')}
    >
      <div className="relative z-10 flex h-[100dvh] w-full flex-col items-center justify-center px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-12 sm:px-6">
        <div className="fv-intro-scene relative">
          <div className="fv-intro-drop">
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

                {GLYPHS.flatMap((glyph, glyphIndex) =>
                  glyph.strokes.map((stroke, strokeIndex) => {
                    const delay =
                      STEM_START + glyphIndex * STEM_STAGGER + strokeIndex * 0.035
                    return (
                      <mask
                        key={`mask-${glyphIndex}-${strokeIndex}`}
                        id={`fv-intro-stem-${glyphIndex}-${strokeIndex}`}
                        maskUnits="userSpaceOnUse"
                        x="-20"
                        y="-20"
                        width="125"
                        height="150"
                      >
                        <path
                          className="fv-intro-stem-mask"
                          d={stroke.d}
                          pathLength={1}
                          fill="none"
                          stroke="#fff"
                          strokeWidth={stroke.width + 5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          style={{ '--stem-delay': `${delay}s` } as CSSProperties}
                        />
                      </mask>
                    )
                  })
                )}
              </defs>

              <g transform={`translate(${WORD_X} ${WORD_Y})`}>
                {GLYPHS.map((glyph, glyphIndex) => (
                  <g key={`${glyph.id}-${glyphIndex}`} transform={`translate(${glyph.x} 0)`}>
                    {glyph.strokes.map((stroke, strokeIndex) => (
                      <g
                        key={strokeIndex}
                        mask={`url(#fv-intro-stem-${glyphIndex}-${strokeIndex})`}
                        fill={STEM_COLORS[stroke.tone]}
                        fillOpacity={STEM_OPACITY[stroke.tone]}
                      >
                        <path d={stroke.ribbon} />
                        <circle
                          cx={stroke.start[0]}
                          cy={stroke.start[1]}
                          r={stroke.capRadius}
                        />
                        <circle cx={stroke.end[0]} cy={stroke.end[1]} r={stroke.capRadius} />
                      </g>
                    ))}

                    {glyph.dot && (
                      <circle
                        className="fv-intro-branch-bud"
                        cx={glyph.dot.cx}
                        cy={glyph.dot.cy}
                        r={glyph.dot.r}
                        fill="url(#fv-intro-olive-deep)"
                        style={
                          {
                            '--bud-delay': `${STEM_START + glyphIndex * STEM_STAGGER + 0.24}s`,
                          } as CSSProperties
                        }
                      />
                    )}

                    {glyph.leaves?.map((leaf, leafIndex) => {
                      const delay =
                        STEM_START +
                        glyphIndex * STEM_STAGGER +
                        LEAF_OFFSET +
                        leafIndex * LEAF_STAGGER
                      return (
                        <g
                          key={leafIndex}
                          transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rotate}) scale(${leaf.scale})`}
                        >
                          <g
                            className="fv-intro-branch-leaf"
                            style={{ '--leaf-delay': `${delay}s` } as CSSProperties}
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
                      )
                    })}
                  </g>
                ))}
              </g>
            </svg>

            <p className="fv-intro-quote mx-auto max-w-xl px-2 text-center font-sans text-[15px] leading-relaxed text-muted sm:text-lg">
              {t('intro.quote')}
            </p>
          </div>

          <svg
            className="fv-intro-birds-svg"
            viewBox={INTRO_VIEWBOX}
            fill="none"
            aria-hidden="true"
          >
            {BIRDS.map((bird, index) => (
              <Bird key={index} spec={bird} />
            ))}
          </svg>
        </div>
      </div>

      <button
        type="button"
        data-sound="none"
        onClick={() => onDoneRef.current()}
        className="fv-intro-skip absolute z-50 inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-surface/85 px-4 py-2 text-sm font-medium text-muted shadow-[var(--shadow-card)] backdrop-blur-sm transition-colors hover:border-line-strong hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/35 focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        style={{
          top: 'max(1rem, env(safe-area-inset-top))',
          right: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        {t('common.skip')}
      </button>
    </div>
  )
}
