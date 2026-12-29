/**
 * Artwork for the opening intro: "Fridge Vision" written in vines and cradled by
 * two olive branches (the same framing as the app logo).
 * Letters are drawn as centre lines, baseline at y = 0, then given a tapered body.
 */
import { INTRO_TIMELINE as T } from '../utils/introTimeline'

export type LeafVariant = 'deep' | 'sage' | 'mist'

export interface Stroke {
  id: string
  kind: 'letter' | 'bough' | 'twig'
  d: string
  body: string
  width: number
  startRadius: number
  endRadius: number
  start: Point
  end: Point
  bounds: { x: number; y: number; width: number; height: number }
  delay: number
  duration: number
}

export interface Leaf {
  id: string
  x: number
  y: number
  rotate: number
  scale: number
  variant: LeafVariant
  delay: number
}

export interface Olive {
  id: string
  x: number
  y: number
  r: number
  delay: number
}

export interface IntroArt {
  viewBox: string
  strokes: Stroke[]
  leaves: Leaf[]
  olives: Olive[]
}

type Point = [number, number]

/** The app's pointed leaf is 76 units long. */
export const LEAF_PATH = 'M0 0C18 -18 50 -18 76 0C50 18 18 18 0 0Z'
export const LEAF_VEIN = 'M2 0C26 -1 52 -1 70 0'

interface Glyph {
  advance: number
  strokes: { d: string; from?: number; to?: number }[]
  /** Small sprouts on the letter: [x, y, angle, scale]. */
  sprouts?: [number, number, number, number][]
}

const GLYPHS: Record<string, Glyph> = {
  F: {
    advance: 52,
    strokes: [
      { d: 'M10 1C7 -28 8 -62 13 -90', from: 11, to: 8 },
      { d: 'M12 -87C25 -94 37 -91 50 -97', from: 8, to: 4 },
      { d: 'M9 -47C19 -51 29 -49 40 -53', from: 7, to: 4 },
    ],
    sprouts: [[50, -97, -38, 0.26], [13, -90, -128, 0.22]],
  },
  r: {
    advance: 34,
    strokes: [
      { d: 'M7 1C6 -18 5 -38 7 -56', from: 10, to: 7 },
      { d: 'M7 -36C11 -53 22 -62 33 -53', from: 7, to: 4.5 },
    ],
  },
  i: {
    advance: 15,
    strokes: [{ d: 'M8 1C6 -18 6 -38 8 -56', from: 10, to: 7 }],
    sprouts: [[4, -70, -52, 0.24]],
  },
  d: {
    advance: 48,
    strokes: [
      { d: 'M40 -42C33 -62 5 -60 5 -29C5 2 31 10 41 -15', from: 7, to: 7 },
      { d: 'M43 1C40 -30 41 -64 45 -96', from: 10.5, to: 6 },
    ],
    sprouts: [[45, -95, -58, 0.28]],
  },
  g: {
    advance: 46,
    strokes: [
      { d: 'M39 -42C32 -62 5 -60 5 -29C5 0 30 8 40 -15', from: 7, to: 7 },
      { d: 'M40 -57C39 -34 43 -4 40 14C36 37 16 39 6 27', from: 9.5, to: 4.5 },
    ],
    sprouts: [[6, 27, -148, 0.2]],
  },
  e: {
    advance: 43,
    strokes: [{ d: 'M7 -29C17 -30 28 -30 39 -31C40 -66 5 -66 5 -28C5 4 29 9 41 -10', from: 8, to: 5 }],
  },
  V: {
    advance: 62,
    strokes: [
      { d: 'M31 1C22 -28 14 -60 3 -92', from: 11, to: 6 },
      { d: 'M31 1C41 -30 48 -62 60 -93', from: 11, to: 6 },
    ],
    sprouts: [[3, -91, -122, 0.26], [60, -92, -52, 0.3]],
  },
  s: {
    advance: 35,
    strokes: [{ d: 'M31 -48C24 -62 5 -58 6 -44C7 -30 30 -31 30 -15C30 3 9 5 3 -9', from: 7.5, to: 6 }],
  },
  o: {
    advance: 47,
    strokes: [{ d: 'M23 -57C11 -57 4 -45 4 -28C4 -10 12 1 23 1C35 1 43 -10 43 -28C43 -46 35 -57 23 -57', from: 8, to: 7 }],
  },
  n: {
    advance: 44,
    strokes: [
      { d: 'M7 1C6 -18 5 -38 7 -56', from: 10, to: 7 },
      { d: 'M7 -37C15 -62 38 -64 38 -36C38 -20 37 -12 39 1', from: 7.5, to: 8.5 },
    ],
    sprouts: [[39, 0, -24, 0.24]],
  },
}

const LETTER_GAP = 10
const SPACE = 34

function wordWidth(word: string) {
  return [...word].reduce((sum, ch) => sum + GLYPHS[ch].advance, 0) + LETTER_GAP * (word.length - 1)
}

const round = (value: number) => Math.round(value * 100) / 100

/** Samples a path made of one M followed by C segments. */
function sample(d: string, steps = 18): Point[] {
  const n = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
  const points: Point[] = [[n[0], n[1]]]
  for (let i = 2; i + 5 < n.length; i += 6) {
    const [px, py] = points[points.length - 1]
    for (let s = 1; s <= steps; s += 1) {
      const t = s / steps
      const u = 1 - t
      points.push([
        u * u * u * px + 3 * u * u * t * n[i] + 3 * u * t * t * n[i + 2] + t * t * t * n[i + 4],
        u * u * u * py + 3 * u * u * t * n[i + 1] + 3 * u * t * t * n[i + 3] + t * t * t * n[i + 5],
      ])
    }
  }
  return points
}

function shift(d: string, dx: number, dy: number) {
  let index = 0
  return d.replace(/-?\d+(\.\d+)?/g, (value) => String(round(Number(value) + (index++ % 2 === 0 ? dx : dy))))
}

function makeStroke(
  id: string,
  kind: Stroke['kind'],
  d: string,
  from: number,
  to: number,
  delay: number,
  duration: number,
): Stroke {
  const points = sample(d)
  const left: string[] = []
  const right: string[] = []
  points.forEach(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)]
    const [bx, by] = points[Math.min(points.length - 1, i + 1)]
    const length = Math.hypot(bx - ax, by - ay) || 1
    const ratio = i / (points.length - 1)
    // A slight ripple keeps the outline looking grown instead of ruled.
    const half = ((from + (to - from) * ratio) * (1 + 0.05 * Math.sin(ratio * 17 + from))) / 2
    const nx = (-(by - ay) / length) * half
    const ny = ((bx - ax) / length) * half
    left.push(`${round(x + nx)} ${round(y + ny)}`)
    right.unshift(`${round(x - nx)} ${round(y - ny)}`)
  })
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const pad = Math.max(from, to) + 8
  return {
    id,
    kind,
    d,
    body: `M${left.join('L')}L${right.join('L')}Z`,
    width: Math.max(from, to),
    startRadius: from / 2,
    endRadius: to / 2,
    start: points[0],
    end: points[points.length - 1],
    bounds: {
      x: Math.floor(Math.min(...xs) - pad),
      y: Math.floor(Math.min(...ys) - pad),
      width: Math.ceil(Math.max(...xs) - Math.min(...xs) + pad * 2),
      height: Math.ceil(Math.max(...ys) - Math.min(...ys) + pad * 2),
    },
    delay,
    duration,
  }
}

const VARIANTS: LeafVariant[] = ['deep', 'sage', 'mist']

function build(stacked: boolean): IntroArt {
  const strokes: Stroke[] = []
  const leaves: Leaf[] = []
  const olives: Olive[] = []

  const first = wordWidth('Fridge')
  const second = wordWidth('Vision')
  const total = stacked ? Math.max(first, second) : first + SPACE + second
  const lineGap = stacked ? 148 : 0
  const placements = [
    { word: 'Fridge', x: stacked ? (total - first) / 2 : 0, y: 0 },
    { word: 'Vision', x: stacked ? (total - second) / 2 : first + SPACE, y: lineGap },
  ]

  // Letters grow one after another, left to right.
  let letter = 0
  for (const { word, x, y } of placements) {
    let cursor = x
    for (const ch of word) {
      const glyph = GLYPHS[ch]
      const delay = T.letterStart + (letter / 11) * T.letterSpread
      glyph.strokes.forEach((stroke, s) => {
        strokes.push(makeStroke(
          `l${letter}-${s}`, 'letter', shift(stroke.d, cursor, y),
          stroke.from ?? 9, stroke.to ?? 6, delay + s * T.strokeStagger, T.letterDuration,
        ))
      })
      glyph.sprouts?.forEach(([sx, sy, angle, scale], s) => {
        const at = delay + T.letterDuration + s * 0.08
        leaves.push({ id: `s${letter}-${s}`, x: cursor + sx, y: y + sy, rotate: angle, scale, variant: 'deep', delay: at })
        leaves.push({
          id: `s${letter}-${s}b`, x: cursor + sx, y: y + sy, rotate: angle + (angle < -90 ? 52 : -52),
          scale: scale * 0.72, variant: 'sage', delay: at + 0.07,
        })
      })
      cursor += glyph.advance + LETTER_GAP
      letter += 1
    }
  }

  // Two olive branches start under the word and curl up around its ends.
  const mid = total / 2
  const base = lineGap + (stacked ? 66 : 62)
  const reach = total / 2 + (stacked ? 26 : 52)
  for (const side of [-1, 1] as const) {
    const at = (dx: number, dy: number) => `${round(mid + side * dx)} ${round(base + dy)}`
    const d = `M${at(-1, 1)}C${at(reach * 0.34, 16)} ${at(reach * 0.66, -4)} ${at(reach * 0.84, -18)}`
      + `C${at(reach * 1.04, -36)} ${at(reach * 1.1, -76)} ${at(reach * 1.02, -108)}`
    const name = side < 0 ? 'left' : 'right'
    strokes.push(makeStroke(`bough-${name}`, 'bough', d, 7.5, 1.6, T.boughStart, T.boughDuration))

    const points = sample(d, 60)
    const nodes = stacked ? 9 : 13
    for (let i = 0; i < nodes; i += 1) {
      const ratio = 0.14 + (i / (nodes - 1)) * 0.85
      const index = Math.min(points.length - 2, Math.round(ratio * (points.length - 1)))
      const [px, py] = points[index]
      const [qx, qy] = points[index + 1]
      const heading = (Math.atan2(qy - py, qx - px) * 180) / Math.PI
      const delay = T.boughStart + ratio * T.boughDuration * 0.95 + 0.12
      const size = (0.44 - ratio * 0.16) * (stacked ? 0.9 : 1)
      // "Outer" points away from the lettering, "inner" leans back toward it.
      const outer = heading + side * 40
      const inner = heading - side * 40
      leaves.push({
        id: `${name}-o${i}`, x: px, y: py, rotate: outer, scale: size,
        variant: VARIANTS[i % 3], delay,
      })
      // Inner leaves stay small under the word so they never cover a letter.
      leaves.push({
        id: `${name}-i${i}`, x: px, y: py, rotate: inner, scale: size * (ratio < 0.66 ? 0.5 : 0.7),
        variant: VARIANTS[(i + 1) % 3], delay: delay + 0.08,
      })
      if (i === 3 || i === 8) {
        olives.push({ id: `${name}-olive${i}`, x: px + side * 5, y: py + 9, r: 4.6, delay: delay + 0.3 })
      }
    }
    const [tx, ty] = points[points.length - 1]
    const [ux, uy] = points[points.length - 4]
    leaves.push({
      id: `${name}-tip`, x: tx, y: ty, rotate: (Math.atan2(ty - uy, tx - ux) * 180) / Math.PI,
      scale: 0.3, variant: 'sage', delay: T.boughStart + T.boughDuration + 0.1,
    })
  }

  const padX = stacked ? 76 : 96
  const top = -138
  const height = base + 62 - top
  return {
    viewBox: `${-padX} ${top} ${round(total + padX * 2)} ${height}`,
    strokes,
    leaves,
    olives,
  }
}

export const INTRO_WIDE = build(false)
export const INTRO_STACKED = build(true)

export const INTRO_CUES = {
  stems: INTRO_WIDE.strokes
    .map((stroke) => ({ time: stroke.delay, weight: stroke.width / 10, duration: stroke.duration }))
    .sort((a, b) => a.time - b.time),
  twigs: INTRO_WIDE.olives.map((olive) => ({ time: olive.delay, weight: 0.8 })).sort((a, b) => a.time - b.time),
  leaves: INTRO_WIDE.leaves
    .map((leaf) => ({ time: leaf.delay, scale: leaf.scale }))
    .sort((a, b) => a.time - b.time),
  quoteAt: T.quoteAt,
  dropAt: T.dropAt,
  doneMs: T.doneMs,
}
