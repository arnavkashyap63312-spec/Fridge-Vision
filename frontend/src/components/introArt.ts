export type StemTone = 'main' | 'sub' | 'fine'
export type LeafVariant = 'deep' | 'sage' | 'mist'

export interface GlyphLeaf {
  x: number
  y: number
  rotate: number
  scale: number
  variant: LeafVariant
}

export interface GlyphStroke {
  d: string
  width: number
  tone: StemTone
  ribbon: string
  start: [number, number]
  end: [number, number]
  capRadius: number
}

export interface Glyph {
  id: string
  x: number
  strokes: GlyphStroke[]
  dot?: { cx: number; cy: number; r: number }
  leaves?: GlyphLeaf[]
}

interface RawGlyphStroke {
  d: string
  width: number
  tone: StemTone
}

interface RawGlyph {
  id: string
  x: number
  strokes: RawGlyphStroke[]
  dot?: { cx: number; cy: number; r: number }
  leaves?: GlyphLeaf[]
}

export interface BirdSpec {
  variant: 0 | 1 | 2
  x: number
  y: number
  scaleX: number
  scaleY: number
  delay: string
  duration: string
  fromX: string
  fromY: string
  fromR: string
  m1X: string
  m1Y: string
  m1R: string
  m2X: string
  m2Y: string
  m2R: string
  liftX: string
  liftY: string
  liftR: string
  m3X: string
  m3Y: string
  m3R: string
  toX: string
  toY: string
  toR: string
}

export const STEM_START = 0.18
export const STEM_STAGGER = 0.075
export const LEAF_OFFSET = 0.4
export const LEAF_STAGGER = 0.045
export const WORD_X = 70
export const WORD_Y = 56
export const INTRO_DONE_MS = 6300
export const INTRO_VIEWBOX = '80 0 760 215'

export const STEM_COLORS: Record<StemTone, string> = {
  main: '#737D66',
  sub: '#7F8871',
  fine: '#89917D',
}

export const STEM_OPACITY: Record<StemTone, number> = {
  main: 0.88,
  sub: 0.8,
  fine: 0.72,
}

const CURVE_STEPS = 18
const MIN_TAPER = 0.62

// The centerline paths are simple M/C curves. Sampling them lets us build a
// tapered twig ribbon for each stroke while keeping the same dash-draw growth.
function sampleCurve(d: string): [number, number][] {
  const tokens = d.match(/[MC]|-?\d*\.?\d+/g) ?? []
  let index = 0
  let x = 0
  let y = 0
  const points: [number, number][] = []

  if (tokens[index++] !== 'M') return points
  x = Number(tokens[index++])
  y = Number(tokens[index++])
  points.push([x, y])

  while (index < tokens.length) {
    if (tokens[index++] !== 'C') break
    const c1x = Number(tokens[index++])
    const c1y = Number(tokens[index++])
    const c2x = Number(tokens[index++])
    const c2y = Number(tokens[index++])
    const ex = Number(tokens[index++])
    const ey = Number(tokens[index++])

    for (let step = 1; step <= CURVE_STEPS; step += 1) {
      const t = step / CURVE_STEPS
      const mt = 1 - t
      const a = mt * mt * mt
      const b = 3 * mt * mt * t
      const c = 3 * mt * t * t
      const e = t * t * t
      points.push([a * x + b * c1x + c * c2x + e * ex, a * y + b * c1y + c * c2y + e * ey])
    }
    x = ex
    y = ey
  }

  return points
}

function round(value: number) {
  return Math.round(value * 100) / 100
}

function buildTaperedStroke(raw: RawGlyphStroke): GlyphStroke {
  const points = sampleCurve(raw.d)
  const distances: number[] = [0]
  for (let i = 1; i < points.length; i += 1) {
    const dx = points[i][0] - points[i - 1][0]
    const dy = points[i][1] - points[i - 1][1]
    distances.push(distances[i - 1] + Math.hypot(dx, dy))
  }
  const total = distances[distances.length - 1] || 1
  const left: string[] = []
  const right: string[] = []

  for (let i = 0; i < points.length; i += 1) {
    const [px, py] = points[i]
    const prev = points[Math.max(0, i - 1)]
    const next = points[Math.min(points.length - 1, i + 1)]
    const dx = next[0] - prev[0]
    const dy = next[1] - prev[1]
    const length = Math.hypot(dx, dy) || 1
    const nx = -dy / length
    const ny = dx / length
    const t = distances[i] / total
    const swell = Math.pow(Math.sin(Math.PI * t), 0.45)
    const half = (raw.width * (MIN_TAPER + (1 - MIN_TAPER) * swell)) / 2

    left.push(`${round(px + nx * half)} ${round(py + ny * half)}`)
    right.push(`${round(px - nx * half)} ${round(py - ny * half)}`)
  }

  const first = points[0]
  const last = points[points.length - 1]
  return {
    ...raw,
    ribbon: `M${left.join('L')}L${right.reverse().join('L')}Z`,
    start: first,
    end: last,
    capRadius: (raw.width * MIN_TAPER) / 2,
  }
}

// Branch-drawn letterforms. Every stroke is an open twig (mostly) so stems
// extend first and leaves unfurl from their tips, matching the corner art.
const RAW_GLYPHS: RawGlyph[] = [
  {
    id: 'F',
    x: 70,
    strokes: [
      { d: 'M16 14 C15 40 14 68 14 94', width: 4.8, tone: 'main' },
      { d: 'M15 17 C28 15 42 15 56 17', width: 4, tone: 'sub' },
      { d: 'M15 50 C26 49 36 49 47 50', width: 3.5, tone: 'sub' },
    ],
    leaves: [
      { x: 56, y: 17, rotate: -42, scale: 0.62, variant: 'sage' },
      { x: 14, y: 76, rotate: 162, scale: 0.56, variant: 'deep' },
    ],
  },
  {
    id: 'r',
    x: 124,
    strokes: [
      { d: 'M18 44 C17 60 17 78 18 94', width: 4.7, tone: 'main' },
      { d: 'M18 63 C24 50 35 43 51 47', width: 3.8, tone: 'sub' },
    ],
    leaves: [{ x: 49, y: 46, rotate: -82, scale: 0.46, variant: 'sage' }],
  },
  {
    id: 'i',
    x: 172,
    strokes: [{ d: 'M26 45 C25 61 25 78 26 94', width: 4.5, tone: 'main' }],
    dot: { cx: 26, cy: 24, r: 4.4 },
    leaves: [{ x: 26, y: 72, rotate: 148, scale: 0.42, variant: 'deep' }],
  },
  {
    id: 'd',
    x: 208,
    strokes: [
      { d: 'M46 14 C45 38 44 64 45 94', width: 4.8, tone: 'main' },
      {
        d: 'M45 74 C42 58 27 49 14 55 C1 62 0 83 15 89 C27 94 40 86 45 74',
        width: 3.8,
        tone: 'sub',
      },
    ],
    leaves: [
      { x: 46, y: 15, rotate: -42, scale: 0.62, variant: 'deep' },
      { x: 10, y: 84, rotate: 158, scale: 0.46, variant: 'sage' },
    ],
  },
  {
    id: 'g',
    x: 262,
    strokes: [
      { d: 'M45 44 C44 62 45 80 45 92 C45 108 29 112 13 103', width: 4.7, tone: 'main' },
      {
        d: 'M45 55 C40 46 23 44 12 52 C0 61 3 81 17 87 C30 92 41 83 45 73',
        width: 3.8,
        tone: 'sub',
      },
    ],
    leaves: [{ x: 13, y: 103, rotate: 154, scale: 0.56, variant: 'deep' }],
  },
  {
    id: 'e',
    x: 314,
    strokes: [
      {
        d: 'M12 68 C26 68 46 67 51 64 C54 50 42 43 28 44 C13 45 4 58 6 73 C8 89 27 94 49 82',
        width: 4.3,
        tone: 'main',
      },
    ],
    leaves: [{ x: 51, y: 64, rotate: -38, scale: 0.56, variant: 'sage' }],
  },
  {
    id: 'V',
    x: 404,
    strokes: [
      { d: 'M10 14 C16 38 22 62 31 92', width: 4.7, tone: 'main' },
      { d: 'M31 92 C38 66 45 40 54 14', width: 4.5, tone: 'main' },
    ],
    leaves: [
      { x: 10, y: 14, rotate: -142, scale: 0.56, variant: 'mist' },
      { x: 31, y: 92, rotate: 88, scale: 0.46, variant: 'deep' },
    ],
  },
  {
    id: 'i',
    x: 464,
    strokes: [{ d: 'M26 45 C25 61 25 78 26 94', width: 4.5, tone: 'main' }],
    dot: { cx: 26, cy: 24, r: 4.4 },
    leaves: [{ x: 26, y: 72, rotate: 146, scale: 0.4, variant: 'sage' }],
  },
  {
    id: 's',
    x: 500,
    strokes: [
      {
        d: 'M48 51 C40 42 19 42 13 53 C7 65 33 66 45 72 C57 78 48 91 32 91 C20 91 10 86 5 78',
        width: 4.3,
        tone: 'main',
      },
    ],
    leaves: [{ x: 5, y: 78, rotate: 148, scale: 0.44, variant: 'deep' }],
  },
  {
    id: 'i',
    x: 554,
    strokes: [{ d: 'M26 45 C25 61 25 78 26 94', width: 4.5, tone: 'main' }],
    dot: { cx: 26, cy: 24, r: 4.4 },
    leaves: [{ x: 26, y: 72, rotate: 100, scale: 0.4, variant: 'mist' }],
  },
  {
    id: 'o',
    x: 590,
    strokes: [
      {
        d: 'M29 43 C43 43 54 54 54 68 C54 82 43 93 29 93 C15 93 4 82 4 68 C4 54 15 43 29 43',
        width: 4.4,
        tone: 'main',
      },
    ],
    leaves: [
      { x: 50, y: 58, rotate: -75, scale: 0.44, variant: 'sage' },
      { x: 48, y: 86, rotate: 52, scale: 0.44, variant: 'sage' },
    ],
  },
  {
    id: 'n',
    x: 646,
    strokes: [
      { d: 'M14 44 C13 60 13 78 14 94', width: 4.6, tone: 'main' },
      { d: 'M14 60 C20 47 36 41 47 49 C53 54 53 68 53 94', width: 3.9, tone: 'sub' },
    ],
    leaves: [{ x: 53, y: 88, rotate: 38, scale: 0.54, variant: 'sage' }],
  },
]

export const GLYPHS: Glyph[] = RAW_GLYPHS.map((glyph) => ({
  ...glyph,
  strokes: glyph.strokes.map(buildTaperedStroke),
}))

export const BIRD_STYLES: Record<number, { body: string; wing: string; wingDark: string; belly: string }> = {
  0: { body: '#C9B79E', wing: '#AF997F', wingDark: '#9E8870', belly: '#F5ECE0' },
  1: { body: '#A7B79A', wing: '#8A9D7D', wingDark: '#7A8E6E', belly: '#EDF1E4' },
  2: { body: '#D9C5A1', wing: '#C1A97E', wingDark: '#AD9470', belly: '#F7EFE1' },
}

// Perch positions touch the F crossbar, the V's right arm and the n's arch.
export const BIRDS: BirdSpec[] = [
  {
    variant: 0,
    x: 178,
    y: 71,
    scaleX: 0.6,
    scaleY: 0.6,
    delay: '2.25s',
    duration: '2.8s',
    fromX: '-1800px',
    fromY: '-200px',
    fromR: '10deg',
    m1X: '-900px',
    m1Y: '-150px',
    m1R: '9deg',
    m2X: '-330px',
    m2Y: '-55px',
    m2R: '4deg',
    liftX: '24px',
    liftY: '-26px',
    liftR: '-10deg',
    m3X: '240px',
    m3Y: '-160px',
    m3R: '-15deg',
    toX: '1800px',
    toY: '-620px',
    toR: '-20deg',
  },
  {
    variant: 1,
    x: 523,
    y: 71,
    scaleX: 0.6,
    scaleY: 0.6,
    delay: '2.36s',
    duration: '2.8s',
    fromX: '1800px',
    fromY: '-180px',
    fromR: '-10deg',
    m1X: '900px',
    m1Y: '-140px',
    m1R: '-9deg',
    m2X: '310px',
    m2Y: '-48px',
    m2R: '-4deg',
    liftX: '-26px',
    liftY: '-28px',
    liftR: '10deg',
    m3X: '-260px',
    m3Y: '-170px',
    m3R: '15deg',
    toX: '-1800px',
    toY: '-640px',
    toR: '22deg',
  },
  {
    variant: 2,
    x: 747,
    y: 99,
    scaleX: -0.6,
    scaleY: 0.6,
    delay: '2.47s',
    duration: '2.8s',
    fromX: '1800px',
    fromY: '-260px',
    fromR: '-12deg',
    m1X: '880px',
    m1Y: '-190px',
    m1R: '-10deg',
    m2X: '300px',
    m2Y: '-70px',
    m2R: '-4deg',
    liftX: '-32px',
    liftY: '-32px',
    liftR: '12deg',
    m3X: '-360px',
    m3Y: '-220px',
    m3R: '18deg',
    toX: '-1800px',
    toY: '-650px',
    toR: '24deg',
  },
]
