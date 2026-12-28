import { useEffect, useRef, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import BotanicalLeaves from './BotanicalLeaves'

interface GlyphLeaf {
  x: number
  y: number
  rotate: number
  scale: number
  tone: 0 | 1
}

interface Glyph {
  id: string
  x: number
  paths: string[]
  dot?: { cx: number; cy: number }
  leaves?: GlyphLeaf[]
}

const GLYPHS: Glyph[] = [
  {
    id: 'F',
    x: 70,
    paths: [
      'M18 16 C14 16 13 20 13 26 L13 88 M13 18 C26 17 38 17 52 18 M13 48 C24 47 34 47 44 48',
    ],
    leaves: [
      { x: 51, y: 19, rotate: 18, scale: 0.58, tone: 0 },
      { x: 13, y: 62, rotate: -142, scale: 0.5, tone: 1 },
    ],
  },
  {
    id: 'r',
    x: 124,
    paths: ['M18 42 C18 56 18 70 18 86 M18 58 C24 46 34 42 48 46'],
    leaves: [{ x: 47, y: 46, rotate: -28, scale: 0.52, tone: 0 }],
  },
  {
    id: 'i',
    x: 174,
    paths: ['M25 44 C25 56 25 70 25 86'],
    dot: { cx: 25, cy: 23 },
    leaves: [{ x: 33, y: 64, rotate: 24, scale: 0.44, tone: 1 }],
  },
  {
    id: 'd',
    x: 210,
    paths: [
      'M46 16 C45 38 45 60 46 86 M46 68 C41 54 24 48 13 56 C0 66 4 84 20 87 C32 89 41 82 46 72',
    ],
    leaves: [
      { x: 45, y: 20, rotate: 16, scale: 0.56, tone: 1 },
      { x: 8, y: 50, rotate: 168, scale: 0.46, tone: 0 },
    ],
  },
  {
    id: 'g',
    x: 264,
    paths: [
      'M46 56 C42 46 26 44 15 52 C2 62 4 82 20 86 C33 89 42 81 46 70 M46 44 C45 60 46 78 46 89 C46 104 28 107 14 98',
    ],
    leaves: [{ x: 45, y: 92, rotate: 42, scale: 0.5, tone: 0 }],
  },
  {
    id: 'e',
    x: 318,
    paths: [
      'M13 68 C26 68 45 68 50 66 C53 52 42 44 28 45 C14 46 5 58 7 72 C9 87 28 91 46 80',
    ],
    leaves: [{ x: 47, y: 61, rotate: 16, scale: 0.52, tone: 1 }],
  },
  {
    id: 'V',
    x: 410,
    paths: ['M8 16 C13 38 20 60 28 88 C36 62 44 38 52 16'],
    leaves: [
      { x: 28, y: 86, rotate: 88, scale: 0.48, tone: 0 },
      { x: 51, y: 22, rotate: -22, scale: 0.46, tone: 1 },
    ],
  },
  {
    id: 'i',
    x: 470,
    paths: ['M25 44 C25 56 25 70 25 86'],
    dot: { cx: 25, cy: 23 },
    leaves: [{ x: 33, y: 60, rotate: 20, scale: 0.42, tone: 0 }],
  },
  {
    id: 's',
    x: 506,
    paths: [
      'M46 50 C38 43 18 43 14 53 C10 64 34 66 44 71 C56 77 48 88 34 88 C22 88 12 84 8 77',
    ],
    leaves: [{ x: 47, y: 48, rotate: 24, scale: 0.48, tone: 1 }],
  },
  {
    id: 'i',
    x: 558,
    paths: ['M25 44 C25 56 25 70 25 86'],
    dot: { cx: 25, cy: 23 },
    leaves: [{ x: 18, y: 61, rotate: -152, scale: 0.42, tone: 0 }],
  },
  {
    id: 'o',
    x: 594,
    paths: [
      'M29 44 C14 44 6 54 6 66 C6 80 16 88 29 88 C43 88 53 80 53 66 C53 54 44 44 29 44 Z',
    ],
    leaves: [
      { x: 8, y: 51, rotate: -146, scale: 0.44, tone: 1 },
      { x: 49, y: 81, rotate: 34, scale: 0.5, tone: 0 },
    ],
  },
  {
    id: 'n',
    x: 648,
    paths: [
      'M14 44 C14 58 14 72 14 88 M14 56 C20 46 36 42 46 50 C52 55 52 68 52 88',
    ],
    leaves: [{ x: 50, y: 49, rotate: -28, scale: 0.5, tone: 1 }],
  },
]

const VINES = [
  { d: 'M0 96 C92 102 118 146 168 158', delay: '0.05s' },
  { d: 'M0 284 C90 250 120 214 190 204', delay: '0.12s' },
  { d: 'M900 88 C810 98 782 142 738 154', delay: '0.1s' },
  { d: 'M900 292 C814 256 778 212 712 198', delay: '0.17s' },
]

const PILE_LEAVES = [
  { x: 210, y: 410, r: -34, s: 0.72, fill: 'var(--primary)', o: 0.72 },
  { x: 275, y: 385, r: 18, s: 0.64, fill: 'var(--green)', o: 0.34 },
  { x: 345, y: 372, r: -14, s: 0.74, fill: 'var(--blush)', o: 0.5 },
  { x: 425, y: 366, r: 8, s: 0.78, fill: 'var(--primary)', o: 0.7 },
  { x: 505, y: 372, r: 22, s: 0.68, fill: 'var(--green)', o: 0.32 },
  { x: 578, y: 388, r: -16, s: 0.72, fill: 'var(--primary)', o: 0.66 },
  { x: 640, y: 414, r: 26, s: 0.6, fill: 'var(--blush)', o: 0.48 },
  { x: 252, y: 442, r: 10, s: 0.58, fill: 'var(--secondary)', o: 0.42 },
  { x: 392, y: 438, r: -8, s: 0.62, fill: 'var(--primary)', o: 0.6 },
  { x: 510, y: 440, r: 16, s: 0.58, fill: 'var(--blush)', o: 0.44 },
  { x: 600, y: 444, r: -22, s: 0.52, fill: 'var(--green)', o: 0.3 },
  { x: 180, y: 446, r: 14, s: 0.48, fill: 'var(--primary)', o: 0.48 },
]

const DRIFT_LEAVES = [
  { sx: 230, sy: 190, mx: 280, my: 382, spin: '148deg', fill: 'var(--primary)' },
  { sx: 660, sy: 175, mx: 610, my: 402, spin: '-132deg', fill: 'var(--blush)' },
  { sx: 390, sy: 150, mx: 390, my: 366, spin: '110deg', fill: 'var(--green)' },
  { sx: 540, sy: 215, mx: 525, my: 392, spin: '-158deg', fill: 'var(--primary)' },
  { sx: 320, sy: 235, mx: 335, my: 420, spin: '165deg', fill: 'var(--secondary)' },
  { sx: 700, sy: 230, mx: 655, my: 426, spin: '-118deg', fill: 'var(--blush)' },
]

interface BirdSpec {
  variant: 0 | 1 | 2
  x: number
  y: number
  sx: number
  sy: number
  fromX: string
  fromY: string
  fromR: string
  toX: string
  toY: string
  toR: string
  delay: string
}

const BIRDS: BirdSpec[] = [
  {
    variant: 0,
    x: 292,
    y: 214,
    sx: 0.78,
    sy: 0.78,
    fromX: '-340px',
    fromY: '-190px',
    fromR: '-16deg',
    toX: '-390px',
    toY: '-230px',
    toR: '-12deg',
    delay: '-0.1s',
  },
  {
    variant: 1,
    x: 480,
    y: 212,
    sx: -0.82,
    sy: 0.82,
    fromX: '360px',
    fromY: '-225px',
    fromR: '14deg',
    toX: '470px',
    toY: '-225px',
    toR: '12deg',
    delay: '-0.05s',
  },
  {
    variant: 2,
    x: 668,
    y: 245,
    sx: 0.72,
    sy: 0.72,
    fromX: '20px',
    fromY: '-255px',
    fromR: '-6deg',
    toX: '300px',
    toY: '-235px',
    toR: '10deg',
    delay: '0s',
  },
]

const BIRD_STYLES: Record<number, { body: string; wing: string; belly: string }> = {
  0: { body: '#C9B79E', wing: '#AF997F', belly: '#F5ECE0' },
  1: { body: '#A7B79A', wing: '#8A9D7D', belly: '#EDF1E4' },
  2: { body: '#D9C5A1', wing: '#C1A97E', belly: '#F7EFE1' },
}

function PileLeaf({ x, y, r, s, fill, o }: { x: number; y: number; r: number; s: number; fill: string; o: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={o}>
      <path d="M0 0 C14 -15 42 -15 62 0 C42 15 14 15 0 0 Z" fill={fill} />
      <path
        d="M4 0 C18 -3 40 -2 56 0"
        fill="none"
        stroke="var(--surface)"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </g>
  )
}

function Bird({ spec }: { spec: BirdSpec }) {
  const colors = BIRD_STYLES[spec.variant]
  return (
    <g transform={`translate(${spec.x} ${spec.y})`}>
      <g
        className="fv-intro-bird-flight"
        style={
          {
            '--from-x': spec.fromX,
            '--from-y': spec.fromY,
            '--from-r': spec.fromR,
            '--to-x': spec.toX,
            '--to-y': spec.toY,
            '--to-r': spec.toR,
            '--bird-delay': spec.delay,
          } as CSSProperties
        }
      >
        <g transform={`scale(${spec.sx} ${spec.sy})`}>
          <g className="fv-intro-bird-hop">
            {/* tail feathers */}
            <path
              d="M-22 -3 C-35 -11 -42 -5 -31 2 C-39 7 -33 13 -20 8 Z"
              fill={colors.wing}
              stroke="rgba(46,51,42,0.25)"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            {/* legs */}
            <path
              d="M-7 18 L-7 29 M-7 29 l-5 3 M-7 29 l5 2 M8 19 L8 30 M8 30 l-5 3 M8 30 l5 2"
              fill="none"
              stroke="#B98874"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            {/* body */}
            <ellipse
              cx="0"
              cy="0"
              rx="25"
              ry="20"
              fill={colors.body}
              stroke="rgba(46,51,42,0.24)"
              strokeWidth="1.3"
            />
            <ellipse cx="5" cy="6" rx="15" ry="12" fill={colors.belly} opacity="0.9" />
            {/* wing */}
            <g className="fv-intro-bird-wing">
              <path
                d="M-14 -6 C-2 -14 14 -8 14 4 C4 12 -10 8 -14 -6 Z"
                fill={colors.wing}
                stroke="rgba(46,51,42,0.22)"
                strokeWidth="1"
                strokeLinejoin="round"
              />
              <path
                d="M-6 -3 C2 -6 8 -2 9 2 M-5 3 C1 1 6 3 7 5"
                stroke="rgba(46,51,42,0.3)"
                strokeWidth="0.7"
                fill="none"
                strokeLinecap="round"
              />
            </g>
            {/* head */}
            <g transform="translate(15 -13)">
              <g className="fv-intro-bird-head">
                <path
                  d="M-2 -14 C-4 -22 2 -22 3 -15"
                  fill="none"
                  stroke={colors.wing}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="15"
                  fill={colors.body}
                  stroke="rgba(46,51,42,0.24)"
                  strokeWidth="1.3"
                />
                <circle cx="6" cy="-3" r="2.5" fill="#2B3027" />
                <circle cx="6.8" cy="-3.8" r="0.8" fill="#F8F4EA" />
                <path
                  d="M13 0 L24 3 L13 8 Z"
                  fill="#D9A45D"
                  stroke="#B6854A"
                  strokeWidth="0.8"
                  strokeLinejoin="round"
                />
                <ellipse cx="7" cy="5" rx="3" ry="2" fill="var(--blush)" opacity="0.5" />
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  )
}

export default function IntroAnimation({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation()
  const stageRef = useRef<HTMLDivElement>(null)
  const onDoneRef = useRef(onDone)

  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    const exitTimer = window.setTimeout(() => {
      // The final cross-fade is handled with a class; unmount just after it finishes.
      stageRef.current?.classList.add('fv-intro-exit')
    }, 5350)
    const doneTimer = window.setTimeout(() => onDoneRef.current(), 6000)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDoneRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(exitTimer)
      window.clearTimeout(doneTimer)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  return (
    <div
      ref={stageRef}
      className="fv-intro-stage fixed inset-0 z-[100] isolate overflow-hidden bg-bg text-ink"
      data-fv-intro="stage"
      role="dialog"
      aria-modal="true"
      aria-label={t('onboarding.appName')}
    >
      <BotanicalLeaves />

      <div className="relative z-10 flex h-[100dvh] w-full flex-col items-center justify-center px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-12 sm:px-6">
        <div className="fv-intro-scene relative w-full">
        <svg
          className="fv-intro-scene-svg h-auto w-full overflow-visible"
          viewBox="0 0 900 520"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="fv-intro-branch" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="60" y2="110">
              <stop offset="0%" stopColor="var(--green)" />
              <stop offset="52%" stopColor="var(--secondary)" />
              <stop offset="100%" stopColor="var(--green)" />
            </linearGradient>
            <linearGradient id="fv-intro-leaf-a" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--primary)" />
              <stop offset="100%" stopColor="var(--green)" stopOpacity="0.78" />
            </linearGradient>
            <linearGradient id="fv-intro-leaf-b" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--green)" stopOpacity="0.72" />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.9" />
            </linearGradient>
            <linearGradient id="fv-intro-pile-mound" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.52" />
              <stop offset="100%" stopColor="var(--green)" stopOpacity="0.2" />
            </linearGradient>
          </defs>

          {/* Soft fallen-branch bed that gathers as the wordmark drifts down */}
          <g className="fv-intro-pile">
            <ellipse cx="450" cy="455" rx="235" ry="14" fill="var(--green)" opacity="0.1" />
            <path
              d="M185 438 C210 396 270 370 340 378 C378 350 462 344 508 370 C574 368 640 392 715 438 C620 462 280 462 185 438 Z"
              fill="url(#fv-intro-pile-mound)"
              stroke="var(--green)"
              strokeOpacity="0.26"
              strokeWidth="1.5"
            />
            <g fill="none" stroke="var(--green)" strokeOpacity="0.42" strokeWidth="2.4" strokeLinecap="round">
              <path d="M218 424 C278 394 342 398 392 418 C440 436 494 426 548 398" />
              <path d="M348 450 C414 426 486 432 560 412 C598 402 632 410 662 426" />
              <path d="M298 382 C330 356 372 358 382 378 C392 398 350 408 322 392" />
              <path d="M530 382 C560 358 598 364 604 386 C610 404 574 412 552 398" />
            </g>
            {PILE_LEAVES.map((leaf, index) => (
              <PileLeaf key={index} {...leaf} />
            ))}
            <g fill="none" stroke="var(--green)" strokeOpacity="0.32" strokeWidth="1.6" strokeLinecap="round">
              <path d="M236 440 C300 420 360 436 420 420 C472 406 528 418 584 440" />
              <path d="M202 418 C238 404 266 410 288 426" />
              <path d="M596 408 C640 394 680 404 704 424" />
            </g>
          </g>

          {/* Thin vines growing in from the corner leaves, then the branch wordmark */}
          <g className="fv-intro-branches">
            <g
              stroke="var(--secondary)"
              strokeOpacity="0.5"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            >
              {VINES.map((vine, index) => (
                <path
                  key={index}
                  className="fv-intro-vine"
                  pathLength={1}
                  vectorEffect="non-scaling-stroke"
                  style={{ '--draw-delay': vine.delay } as CSSProperties}
                  d={vine.d}
                />
              ))}
            </g>

            <g transform="translate(59 112)">
              {GLYPHS.map((glyph, index) => {
                const drawDelay = `${0.34 + index * 0.065}s`
                const detailDelay = `${0.6 + index * 0.065}s`
                return (
                  <g key={`${glyph.id}-${index}`} transform={`translate(${glyph.x} 0)`}>
                    {glyph.paths.map((path, pathIndex) => (
                      <path
                        key={pathIndex}
                        className="fv-intro-letter-path"
                        d={path}
                        pathLength={1}
                        style={{ '--draw-delay': drawDelay } as CSSProperties}
                        stroke="url(#fv-intro-branch)"
                        strokeWidth="7.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ))}
                    {glyph.dot && (
                      <circle
                        className="fv-intro-letter-dot"
                        cx={glyph.dot.cx}
                        cy={glyph.dot.cy}
                        r="5.4"
                        style={{ '--dot-delay': detailDelay } as CSSProperties}
                        fill="url(#fv-intro-branch)"
                      />
                    )}
                    {glyph.leaves?.map((leaf, leafIndex) => (
                      <g
                        key={leafIndex}
                        transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rotate}) scale(${leaf.scale})`}
                      >
                        <g
                          className="fv-intro-letter-leaf"
                          style={
                            {
                              '--leaf-delay': `${0.62 + index * 0.06 + leafIndex * 0.04}s`,
                            } as CSSProperties
                          }
                        >
                          <path
                            d="M0 0 C8 -11 22 -11 32 0 C22 10 8 10 0 0 Z"
                            fill={leaf.tone === 0 ? 'url(#fv-intro-leaf-a)' : 'url(#fv-intro-leaf-b)'}
                            stroke="var(--green)"
                            strokeOpacity="0.32"
                            strokeWidth="0.9"
                          />
                          <path
                            d="M3 0 C12 -2 21 -2 28 0"
                            stroke="var(--surface)"
                            strokeOpacity="0.55"
                            strokeWidth="0.8"
                            strokeLinecap="round"
                          />
                        </g>
                      </g>
                    ))}
                  </g>
                )
              })}
            </g>
          </g>

          {/* Loose leaves that drift down with the branches, then return to their corners */}
          {DRIFT_LEAVES.map((leaf, index) => (
            <g
              key={index}
              className="fv-intro-drift-leaf"
              style={
                {
                  '--sx': `${leaf.sx}px`,
                  '--sy': `${leaf.sy}px`,
                  '--mx': `${leaf.mx}px`,
                  '--my': `${leaf.my}px`,
                  '--spin': leaf.spin,
                } as CSSProperties
              }
            >
              <path
                d="M0 0 C6 -7 17 -7 24 0 C17 7 6 7 0 0 Z"
                fill={leaf.fill}
                stroke="var(--green)"
                strokeOpacity="0.3"
                strokeWidth="0.7"
              />
              <path
                d="M3 0 C9 -2 16 -2 21 0"
                stroke="var(--surface)"
                strokeOpacity="0.55"
                strokeWidth="0.8"
                strokeLinecap="round"
              />
            </g>
          ))}

          {/* A few small soft-style birds fly in, rest on the fallen branches, then leave */}
          {BIRDS.map((bird, index) => (
            <Bird key={index} spec={bird} />
          ))}
        </svg>

        <div className="pointer-events-none absolute inset-x-0 top-[47%] flex justify-center px-2">
          <p className="fv-intro-quote max-w-xl text-center font-sans text-base leading-relaxed text-muted sm:text-lg">
            {t('intro.quote')}
          </p>
        </div>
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
