/**
 * Artwork for the opening intro: an olive tree grows a branch, the branch sprouts
 * "Fridge Vision", then it snaps off and falls while the tree stays behind.
 * Letters are drawn as centre lines, baseline at y = 0, then given a tapered body.
 */
import { INTRO_TIMELINE as T } from '../utils/introTimeline'

export type LeafVariant = 'deep' | 'sage' | 'mist'

export interface Stroke {
  id: string
  kind: 'letter' | 'bough' | 'trunk'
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

export interface Plant {
  strokes: Stroke[]
  leaves: Leaf[]
  olives: Olive[]
}

export interface IntroArt {
  viewBox: string
  tree: Plant
  /** Everything that snaps off: the lettered branch(es). */
  branch: Plant
  /** Where the branch breaks away from the trunk. */
  pivot: [number, number]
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

const headingAt = (points: Point[], index: number) => {
  const [px, py] = points[Math.max(0, index - 2)]
  const [qx, qy] = points[Math.min(points.length - 1, index + 2)]
  return (Math.atan2(qy - py, qx - px) * 180) / Math.PI
}

/** A limb of the tree with leaves along its outer half. */
function addLimb(plant: Plant, id: string, d: string, from: number, delay: number) {
  plant.strokes.push(makeStroke(id, 'trunk', d, from, 2, delay, 0.6))
  const points = sample(d, 30)
  const nodes = 6
  for (let i = 0; i < nodes; i += 1) {
    const ratio = 0.3 + (i / (nodes - 1)) * 0.7
    const index = Math.round(ratio * (points.length - 1))
    const [x, y] = points[index]
    const heading = headingAt(points, index)
    const at = delay + ratio * 0.6
    for (const side of [-1, 1]) {
      plant.leaves.push({
        id: `${id}-${i}-${side}`, x, y, rotate: heading + side * 48,
        scale: 0.62 - ratio * 0.18, variant: VARIANTS[(i + side + 1) % 3], delay: at + (side + 1) * 0.04,
      })
    }
    // A few broad, faint leaves give the crown some depth.
    if (i % 2 === 1) {
      plant.leaves.push({ id: `${id}-${i}-mist`, x, y, rotate: heading - 100 + i * 37, scale: 0.98, variant: 'mist', delay: at + 0.15 })
    }
    if (i === 3) plant.olives.push({ id: `${id}-olive`, x: x + 4, y: y + 9, r: 4.6, delay: at + 0.35 })
  }
  const [tx, ty] = points[points.length - 1]
  plant.leaves.push({
    id: `${id}-tip`, x: tx, y: ty, rotate: headingAt(points, points.length - 1),
    scale: 0.34, variant: 'sage', delay: delay + 0.7,
  })
}

function build(stacked: boolean): IntroArt {
  const tree: Plant = { strokes: [], leaves: [], olives: [] }
  const branch: Plant = { strokes: [], leaves: [], olives: [] }

  const first = wordWidth('Fridge')
  const second = wordWidth('Vision')
  const total = stacked ? Math.max(first, second) : first + SPACE + second
  const lineGap = stacked ? 148 : 0
  const trunkX = stacked ? -58 : -100
  const ground = lineGap + 168

  // Trunk, then the crown.
  const trunk = `M${trunkX - 6} ${ground}C${trunkX + 10} ${ground - 55} ${trunkX - 16} ${ground - 105} ${trunkX} ${ground - 158}`
    + (stacked ? `C${trunkX + 12} ${ground - 210} ${trunkX - 12} ${ground - 262} ${trunkX} ${ground - 310}` : '')
    + `C${trunkX + 12} -35 ${trunkX - 10} -80 ${trunkX + 4} -122`
  tree.strokes.push(makeStroke('trunk', 'trunk', trunk, 32, 8, T.trunkStart, T.trunkDuration))
  const x = trunkX
  const reach = stacked ? 0.62 : 1
  addLimb(tree, 'limb-a', `M${x + 2} -48C${x - 30 * reach} -62 ${x - 55 * reach} -68 ${x - 88 * reach} -100`, 9, 0.55)
  addLimb(tree, 'limb-b', `M${x + 1} -84C${x + 14} -120 ${x + 48} -140 ${x + 92} -143`, 8, 0.7)
  addLimb(tree, 'limb-c', `M${x + 3} -118C${x - 8} -140 ${x - 36 * reach} -156 ${x - 46 * reach} -184`, 7, 0.85)
  addLimb(tree, 'limb-d', `M${x + 3} -118C${x + 12} -145 ${x + 26} -166 ${x + 58} -186`, 7, 0.95)
  // Grass tufts at the foot of the tree.
  ;[-168, -146, -118, -64, -34, -14].forEach((angle, i) => {
    tree.leaves.push({
      id: `grass-${i}`, x: trunkX - 6 + (i < 3 ? -10 : 10), y: ground, rotate: angle,
      scale: 0.32 + (i % 3) * 0.05, variant: VARIANTS[i % 3], delay: 0.15 + i * 0.05,
    })
  })

  const lines = [
    { word: 'Fridge', x: stacked ? (total - first) / 2 : 0, y: 0 },
    { word: 'Vision', x: stacked ? (total - second) / 2 : first + SPACE, y: lineGap },
  ]

  // The branch reaches out from the trunk; letters sprout as its tip passes them.
  const growBranch = (id: string, y: number, end: number, delay: number) => {
    const start = trunkX + 2
    const span = end - start
    const at = (ratio: number, dy: number) => `${round(start + span * ratio)} ${round(y + dy)}`
    const d = `M${at(0, 22)}C${at(0.07, 6)} ${at(0.12, 3)} ${at(0.22, 3)}`
      + `C${at(0.36, 3)} ${at(0.45, 7)} ${at(0.6, 4)}`
      + `C${at(0.75, 1)} ${at(0.9, 8)} ${at(1, -8)}`
    branch.strokes.push(makeStroke(id, 'bough', d, 16, 3.5, delay, T.branchDuration))
    const reachedAt = (px: number) => delay + ((px - start) / span) * T.branchDuration * 0.9
    const points = sample(d, 30)
    const [tx, ty] = points[points.length - 1]
    for (const [i, turn] of [-48, 30].entries()) {
      branch.leaves.push({
        id: `${id}-tip${i}`, x: tx, y: ty, rotate: turn, scale: 0.34 - i * 0.06,
        variant: VARIANTS[i], delay: delay + T.branchDuration,
      })
    }
    // Small leaves hang underneath, away from the letters.
    for (let i = 0; i < (stacked ? 5 : 8); i += 1) {
      const index = Math.round(((i + 1) / (stacked ? 6 : 9)) * (points.length - 1))
      const [px, py] = points[index]
      branch.leaves.push({
        id: `${id}-under${i}`, x: px, y: py + 3, rotate: i % 2 ? 42 : 138, scale: 0.24,
        variant: VARIANTS[i % 3], delay: reachedAt(px) + 0.3,
      })
    }
    return reachedAt
  }

  const single = stacked ? null : growBranch('branch', 0, total + 34, T.branchStart)

  let letter = 0
  lines.forEach(({ word, x: left, y }, line) => {
    const reachedAt = single
      ?? growBranch(`branch-${line}`, y, left + wordWidth(word) + 26, T.branchStart + line * 0.35)
    let cursor = left
    for (const ch of word) {
      const glyph = GLYPHS[ch]
      const delay = reachedAt(cursor) + 0.12
      glyph.strokes.forEach((stroke, s) => {
        branch.strokes.push(makeStroke(
          `l${letter}-${s}`, 'letter', shift(stroke.d, cursor, y),
          stroke.from ?? 9, stroke.to ?? 6, delay + s * T.strokeStagger, T.letterDuration,
        ))
      })
      glyph.sprouts?.forEach(([sx, sy, angle, scale], s) => {
        const at = delay + T.letterDuration + s * 0.08
        branch.leaves.push({ id: `s${letter}-${s}`, x: cursor + sx, y: y + sy, rotate: angle, scale, variant: 'deep', delay: at })
        branch.leaves.push({
          id: `s${letter}-${s}b`, x: cursor + sx, y: y + sy, rotate: angle + (angle < -90 ? 52 : -52),
          scale: scale * 0.72, variant: 'sage', delay: at + 0.07,
        })
      })
      cursor += glyph.advance + LETTER_GAP
      letter += 1
    }
  })

  const left = trunkX - (stacked ? 88 : 135)
  const right = total + (stacked ? 70 : 78)
  const top = -218
  return {
    viewBox: `${left} ${top} ${round(right - left)} ${ground + 14 - top}`,
    tree,
    branch,
    pivot: [trunkX, stacked ? lineGap / 2 : 8],
  }
}

export const INTRO_WIDE = build(false)
export const INTRO_STACKED = build(true)

const ALL_STROKES = [...INTRO_WIDE.tree.strokes, ...INTRO_WIDE.branch.strokes]
const ALL_LEAVES = [...INTRO_WIDE.tree.leaves, ...INTRO_WIDE.branch.leaves]

export const INTRO_CUES = {
  stems: ALL_STROKES
    .map((stroke) => ({ time: stroke.delay, weight: stroke.width / 16, duration: stroke.duration }))
    .sort((a, b) => a.time - b.time),
  twigs: INTRO_WIDE.tree.olives.map((olive) => ({ time: olive.delay, weight: 0.8 })).sort((a, b) => a.time - b.time),
  leaves: ALL_LEAVES
    .map((leaf) => ({ time: leaf.delay, scale: leaf.scale }))
    .sort((a, b) => a.time - b.time),
  quoteAt: T.quoteAt,
  dropAt: T.dropAt,
  doneMs: T.doneMs,
}
