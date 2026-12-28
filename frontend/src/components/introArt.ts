import { INTRO_TIMELINE as T } from '../utils/introTimeline'

export type StemTone = 'main' | 'sub' | 'fine'
export type LeafVariant = 'deep' | 'sage' | 'mist'
export type BranchKind = 'stem' | 'twig'

interface RawBranch {
  id: string
  d: string
  width: number
  tone?: StemTone
  kind?: BranchKind
  taper?: number
}

interface RawLeaf {
  branch: string
  t: number
  angle: number
  stem?: number
  curve?: number
  scale: number
  variant: LeafVariant
}

interface RawBud {
  cx: number
  cy: number
  r: number
  twig?: string
}

interface RawGlyph {
  id: string
  x: number
  y: number
  branches: RawBranch[]
  leaves?: RawLeaf[]
  buds?: RawBud[]
}

interface BranchDraft {
  id: string
  glyphId: string
  kind: BranchKind
  d: string
  ribbon: string
  width: number
  tone: StemTone
  start: [number, number]
  end: [number, number]
  startRadius: number
  endRadius: number
  points: [number, number][]
}

export interface FinalBranch extends BranchDraft {
  delay: number
  duration: number
}

export interface FinalLeaf {
  id: string
  x: number
  y: number
  rotate: number
  scale: number
  variant: LeafVariant
  delay: number
}

export interface FinalBud {
  cx: number
  cy: number
  r: number
  delay: number
}

export interface FinalGlyph {
  id: string
  x: number
  y: number
  branches: FinalBranch[]
  leaves: FinalLeaf[]
  buds: FinalBud[]
}

interface LeafDraft {
  id: string
  glyphId: string
  x: number
  y: number
  rotate: number
  scale: number
  variant: LeafVariant
  petioleId: string
  delay: number
}

interface GlyphDraft {
  id: string
  x: number
  y: number
  branches: BranchDraft[]
  leaves: LeafDraft[]
  buds: RawBud[]
  isRunner: boolean
}

export const WORD_X = 96
export const WORD_Y = 64
export const INTRO_VIEWBOX = '0 0 840 250'

export const STEM_COLORS: Record<StemTone, string> = {
  main: '#6E7861',
  sub: '#7D8670',
  fine: '#8A937D',
}

export const STEM_OPACITY: Record<StemTone, number> = {
  main: 0.92,
  sub: 0.86,
  fine: 0.8,
}

const CURVE_STEPS = 24
const DEG = Math.PI / 180

const round = (value: number) => Math.round(value * 100) / 100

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

function buildBranch(raw: RawBranch, glyphId: string): BranchDraft {
  const points = sampleCurve(raw.d)
  const distances: number[] = [0]
  for (let i = 1; i < points.length; i += 1) {
    const dx = points[i][0] - points[i - 1][0]
    const dy = points[i][1] - points[i - 1][1]
    distances.push(distances[i - 1] + Math.hypot(dx, dy))
  }
  const total = distances[distances.length - 1] || 1
  const kind = raw.kind ?? 'stem'
  const baseWidth = raw.width * (kind === 'stem' ? 1.3 : 1.08)
  const minRatio = raw.taper ?? (kind === 'twig' ? 0.42 : 0.14)
  const phase = (glyphId.length + raw.width * 7 + points[0][0] * 0.013) % Math.PI
  const widthAt = (t: number) => {
    const taper = Math.pow(1 - t, 0.74)
    const wobble = 1 + 0.06 * Math.sin(t * Math.PI * 2.4 + phase)
    return baseWidth * (minRatio + (1 - minRatio) * taper) * wobble
  }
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
    const half = widthAt(distances[i] / total) / 2
    left.push(`${round(px + nx * half)} ${round(py + ny * half)}`)
    right.push(`${round(px - nx * half)} ${round(py - ny * half)}`)
  }

  const first = points[0]
  const last = points[points.length - 1]
  return {
    id: `${glyphId}:${raw.id}`,
    glyphId,
    kind,
    d: raw.d,
    ribbon: `M${left.join('L')}L${right.reverse().join('L')}Z`,
    width: baseWidth,
    tone: raw.tone ?? (raw.width >= 6 ? 'main' : raw.width >= 3.5 ? 'sub' : 'fine'),
    start: first as [number, number],
    end: last as [number, number],
    startRadius: widthAt(0) / 2,
    endRadius: widthAt(1) / 2,
    points,
  }
}

function pointAlong(branch: BranchDraft, t: number): { x: number; y: number } {
  const points = branch.points
  const clamped = Math.max(0, Math.min(1, t))
  const distances: number[] = [0]
  for (let i = 1; i < points.length; i += 1) {
    distances.push(
      distances[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]),
    )
  }
  const target = distances[distances.length - 1] * clamped
  for (let i = 1; i < points.length; i += 1) {
    if (distances[i] >= target) {
      const span = distances[i] - distances[i - 1] || 1
      const local = (target - distances[i - 1]) / span
      return {
        x: points[i - 1][0] + (points[i][0] - points[i - 1][0]) * local,
        y: points[i - 1][1] + (points[i][1] - points[i - 1][1]) * local,
      }
    }
  }
  const last = points[points.length - 1]
  return { x: last[0], y: last[1] }
}

function leafFromBranch(
  glyphId: string,
  index: number,
  raw: RawLeaf,
  branch: BranchDraft,
): { petiole: RawBranch; leaf: LeafDraft } {
  const anchor = pointAlong(branch, raw.t)
  const rad = raw.angle * DEG
  const dirX = Math.cos(rad)
  const dirY = Math.sin(rad)
  const stemLength = raw.stem ?? 12
  const curve = raw.curve ?? 0
  const perpX = -dirY
  const perpY = dirX
  const endX = anchor.x + dirX * stemLength
  const endY = anchor.y + dirY * stemLength
  const ctrlX = anchor.x + dirX * stemLength * 0.5 + perpX * curve
  const ctrlY = anchor.y + dirY * stemLength * 0.5 + perpY * curve
  const cp1X = anchor.x + (ctrlX - anchor.x) * (2 / 3)
  const cp1Y = anchor.y + (ctrlY - anchor.y) * (2 / 3)
  const cp2X = endX + (ctrlX - endX) * (2 / 3)
  const cp2Y = endY + (ctrlY - endY) * (2 / 3)
  const d = `M${round(anchor.x)} ${round(anchor.y)} C${round(cp1X)} ${round(cp1Y)} ${round(cp2X)} ${round(cp2Y)} ${round(endX)} ${round(endY)}`
  const rotate = Math.atan2(endY - ctrlY, endX - ctrlX) / DEG
  const petioleId = `p${index}`
  return {
    petiole: {
      id: petioleId,
      d,
      width: Math.max(1.55, Math.min(2.15, stemLength * 0.13)),
      tone: 'fine',
      kind: 'twig',
      taper: 0.5,
    },
    leaf: {
      id: `${glyphId}:leaf-${index}`,
      glyphId,
      x: endX,
      y: endY,
      rotate,
      scale: raw.scale * 1.12,
      variant: raw.variant,
      petioleId: `${glyphId}:${petioleId}`,
      delay: 0,
    },
  }
}

const RAW_GLYPHS: RawGlyph[] = [
  // A broad runner branch anchors every letter into one living plant. Its base
  // is thick and it tapers to a fine tip.
  {
    id: 'runner',
    x: 0,
    y: 0,
    branches: [
      {
        id: 'main',
        kind: 'stem',
        tone: 'main',
        width: 10.5,
        taper: 0.15,
        d: 'M58 178 C96 164 142 172 190 170 C250 168 296 166 346 172 C376 176 396 177 420 172 C458 165 488 168 524 170 C568 173 602 168 640 170 C690 173 736 164 784 167 C798 168 808 164 816 158',
      },
      {
        id: 'gapTwig',
        kind: 'twig',
        width: 2.7,
        d: 'M408 171 C410 160 412 151 416 143',
      },
      {
        id: 'pegTwig',
        kind: 'twig',
        width: 2.4,
        d: 'M536 171 C542 180 549 189 556 196',
      },
    ],
    leaves: [
      { branch: 'main', t: 0.012, angle: 150, stem: 12, scale: 0.46, variant: 'deep' },
      { branch: 'main', t: 0.018, angle: -155, stem: 11, scale: 0.34, variant: 'mist' },
      { branch: 'main', t: 0.026, angle: 108, stem: 9, scale: 0.28, variant: 'sage' },
      { branch: 'main', t: 0.19, angle: 118, stem: 10, scale: 0.32, variant: 'mist' },
      { branch: 'main', t: 0.21, angle: 64, stem: 9, scale: 0.28, variant: 'sage' },
      { branch: 'gapTwig', t: 0.94, angle: -124, stem: 10, scale: 0.36, variant: 'deep' },
      { branch: 'gapTwig', t: 0.98, angle: -78, stem: 11, scale: 0.44, variant: 'sage' },
      { branch: 'gapTwig', t: 1, angle: -36, stem: 9, scale: 0.3, variant: 'mist' },
      { branch: 'pegTwig', t: 0.94, angle: 38, stem: 9, scale: 0.36, variant: 'sage' },
      { branch: 'pegTwig', t: 1, angle: 84, stem: 10, scale: 0.3, variant: 'mist' },
      { branch: 'main', t: 0.78, angle: 112, stem: 11, scale: 0.34, variant: 'deep' },
      { branch: 'main', t: 0.81, angle: 64, stem: 9, scale: 0.28, variant: 'sage' },
      { branch: 'main', t: 0.972, angle: -112, stem: 10, scale: 0.42, variant: 'deep' },
      { branch: 'main', t: 0.985, angle: -66, stem: 11, scale: 0.36, variant: 'sage' },
      { branch: 'main', t: 0.996, angle: -22, stem: 9, scale: 0.3, variant: 'mist' },
    ],
  },
  {
    id: 'F',
    x: WORD_X,
    y: WORD_Y,
    branches: [
      { id: 'stem', width: 9.6, taper: 0.16, d: 'M16 104 C20 82 9 58 14 38 C16 28 12 20 14 14' },
      { id: 'top', width: 6.4, taper: 0.24, d: 'M14 18 C27 14 42 12 57 16' },
      { id: 'mid', width: 5.4, taper: 0.24, d: 'M14 54 C26 51 37 50 48 52' },
      { id: 'topTwig', kind: 'twig', width: 2.5, d: 'M33 14 C35 9 40 5 45 3' },
    ],
    leaves: [
      { branch: 'top', t: 0.96, angle: -106, stem: 10, scale: 0.34, variant: 'mist' },
      { branch: 'top', t: 0.99, angle: -62, stem: 12, scale: 0.48, variant: 'deep' },
      { branch: 'top', t: 1, angle: -22, stem: 10, scale: 0.38, variant: 'sage' },
      { branch: 'mid', t: 0.95, angle: -112, stem: 9, scale: 0.3, variant: 'mist' },
      { branch: 'mid', t: 1, angle: -68, stem: 10, scale: 0.36, variant: 'sage' },
      { branch: 'stem', t: 0.08, angle: 138, stem: 10, scale: 0.34, variant: 'deep' },
    ],
  },
  {
    id: 'r',
    x: WORD_X + 54,
    y: WORD_Y,
    branches: [
      { id: 'stem', width: 9, taper: 0.16, d: 'M14 104 C17 86 12 66 15 46' },
      { id: 'arm', width: 5.6, taper: 0.24, d: 'M15 64 C22 51 36 43 50 46' },
    ],
    leaves: [
      { branch: 'arm', t: 0.95, angle: -100, stem: 9, scale: 0.32, variant: 'mist' },
      { branch: 'arm', t: 1, angle: -54, stem: 11, scale: 0.46, variant: 'deep' },
      { branch: 'stem', t: 0.08, angle: 60, stem: 10, scale: 0.3, variant: 'sage' },
    ],
  },
  {
    id: 'i1',
    x: WORD_X + 100,
    y: WORD_Y,
    branches: [
      { id: 'stem', width: 8.5, taper: 0.16, d: 'M20 104 C22 88 18 66 21 48' },
      { id: 'budTwig', kind: 'twig', width: 2.4, taper: 0.45, d: 'M21 48 C22 40 20 31 21 24' },
    ],
    buds: [{ cx: 21, cy: 22.5, r: 4.8, twig: 'budTwig' }],
    leaves: [
      { branch: 'stem', t: 0.08, angle: 145, stem: 9, scale: 0.32, variant: 'deep' },
      { branch: 'stem', t: 0.06, angle: 62, stem: 8, scale: 0.26, variant: 'sage' },
    ],
  },
  {
    id: 'd',
    x: WORD_X + 136,
    y: WORD_Y,
    branches: [
      { id: 'stem', width: 9.4, taper: 0.16, d: 'M38 104 C41 84 31 60 34 36 C36 25 33 18 34 12' },
      { id: 'bowl', width: 6.2, taper: 0.22, d: 'M38 78 C36 62 25 50 13 53 C2 57 -1 77 8 91 C16 102 32 99 38 86' },
      { id: 'topTwig', kind: 'twig', width: 2.3, d: 'M33 30 C38 24 43 20 48 18' },
    ],
    leaves: [
      { branch: 'stem', t: 0.95, angle: -108, stem: 10, scale: 0.34, variant: 'sage' },
      { branch: 'stem', t: 0.985, angle: -62, stem: 12, scale: 0.48, variant: 'deep' },
      { branch: 'stem', t: 1, angle: -18, stem: 10, scale: 0.34, variant: 'mist' },
      { branch: 'topTwig', t: 0.95, angle: -34, stem: 8, scale: 0.28, variant: 'sage' },
      { branch: 'bowl', t: 0.58, angle: 118, stem: 9, scale: 0.32, variant: 'sage' },
    ],
  },
  {
    id: 'g',
    x: WORD_X + 190,
    y: WORD_Y,
    branches: [
      { id: 'stem', width: 8.8, taper: 0.16, d: 'M40 46 C42 66 39 88 39 100 C39 112 25 117 10 108' },
      { id: 'bowl', width: 6, taper: 0.22, d: 'M40 58 C34 49 20 46 10 53 C0 61 2 80 14 88 C26 95 37 86 40 76' },
    ],
    leaves: [
      { branch: 'stem', t: 0.02, angle: -25, stem: 10, scale: 0.36, variant: 'sage' },
      { branch: 'stem', t: 0.94, angle: 140, stem: 11, scale: 0.38, variant: 'deep' },
      { branch: 'stem', t: 1, angle: 82, stem: 9, scale: 0.3, variant: 'sage' },
    ],
  },
  {
    id: 'e',
    x: WORD_X + 242,
    y: WORD_Y,
    branches: [
      { id: 'loop', width: 8, taper: 0.18, d: 'M8 76 C6 60 18 46 32 46 C46 46 53 58 50 67 C46 72 28 72 10 72' },
      { id: 'tail', width: 6, taper: 0.22, d: 'M8 76 C10 90 26 98 47 88' },
    ],
    leaves: [
      { branch: 'loop', t: 0.45, angle: -108, stem: 9, scale: 0.32, variant: 'sage' },
      { branch: 'loop', t: 0.5, angle: -55, stem: 11, scale: 0.44, variant: 'deep' },
      { branch: 'tail', t: 0.95, angle: -22, stem: 9, scale: 0.34, variant: 'sage' },
    ],
  },
  {
    id: 'V',
    x: WORD_X + 334,
    y: WORD_Y,
    branches: [
      { id: 'left', width: 8.4, taper: 0.17, d: 'M30 104 C24 78 15 44 8 14' },
      { id: 'right', width: 8.4, taper: 0.17, d: 'M30 104 C35 78 44 44 54 14' },
      { id: 'armTwig', kind: 'twig', width: 2.2, d: 'M44 42 C49 36 54 32 59 30' },
    ],
    leaves: [
      { branch: 'left', t: 0.96, angle: -118, stem: 9, scale: 0.32, variant: 'mist' },
      { branch: 'left', t: 0.99, angle: -72, stem: 11, scale: 0.44, variant: 'deep' },
      { branch: 'right', t: 0.96, angle: -112, stem: 9, scale: 0.34, variant: 'deep' },
      { branch: 'right', t: 0.99, angle: -58, stem: 12, scale: 0.46, variant: 'sage' },
      { branch: 'right', t: 1, angle: -18, stem: 10, scale: 0.34, variant: 'mist' },
      { branch: 'left', t: 0.06, angle: 128, stem: 10, scale: 0.34, variant: 'sage' },
      { branch: 'right', t: 0.05, angle: 62, stem: 10, scale: 0.32, variant: 'mist' },
    ],
  },
  {
    id: 'i2',
    x: WORD_X + 394,
    y: WORD_Y,
    branches: [
      { id: 'stem', width: 8.5, taper: 0.16, d: 'M21 104 C23 88 19 66 22 48' },
      { id: 'budTwig', kind: 'twig', width: 2.4, taper: 0.45, d: 'M22 48 C23 40 21 31 22 24' },
    ],
    buds: [{ cx: 22, cy: 22.5, r: 4.7, twig: 'budTwig' }],
    leaves: [
      { branch: 'stem', t: 0.08, angle: 145, stem: 9, scale: 0.3, variant: 'sage' },
      { branch: 'stem', t: 0.06, angle: 58, stem: 8, scale: 0.26, variant: 'deep' },
    ],
  },
  {
    id: 's',
    x: WORD_X + 430,
    y: WORD_Y,
    branches: [
      { id: 'main', width: 8.2, taper: 0.18, d: 'M48 52 C40 43 19 43 13 54 C7 66 33 68 45 74 C57 80 49 97 31 96 C19 95 9 91 4 83' },
    ],
    leaves: [
      { branch: 'main', t: 0.03, angle: -95, stem: 9, scale: 0.3, variant: 'sage' },
      { branch: 'main', t: 0.08, angle: -50, stem: 10, scale: 0.38, variant: 'deep' },
      { branch: 'main', t: 0.97, angle: 152, stem: 9, scale: 0.3, variant: 'mist' },
    ],
  },
  {
    id: 'i3',
    x: WORD_X + 484,
    y: WORD_Y,
    branches: [
      { id: 'stem', width: 8.5, taper: 0.16, d: 'M21 104 C23 88 19 66 22 48' },
      { id: 'budTwig', kind: 'twig', width: 2.4, taper: 0.45, d: 'M22 48 C23 40 21 31 22 24' },
    ],
    buds: [{ cx: 22, cy: 22.5, r: 4.7, twig: 'budTwig' }],
    leaves: [
      { branch: 'stem', t: 0.08, angle: 145, stem: 9, scale: 0.3, variant: 'deep' },
      { branch: 'stem', t: 0.06, angle: 62, stem: 8, scale: 0.26, variant: 'mist' },
    ],
  },
  {
    id: 'o',
    x: WORD_X + 520,
    y: WORD_Y,
    branches: [
      { id: 'left', width: 7.8, taper: 0.2, d: 'M27 98 C12 98 2 84 2 70 C2 56 13 45 27 45' },
      { id: 'right', width: 7.8, taper: 0.2, d: 'M27 98 C42 98 52 84 52 70 C52 56 42 45 27 45' },
    ],
    leaves: [
      { branch: 'left', t: 0.98, angle: -108, stem: 9, scale: 0.34, variant: 'sage' },
      { branch: 'left', t: 1, angle: -58, stem: 11, scale: 0.42, variant: 'deep' },
      { branch: 'left', t: 0.04, angle: 142, stem: 10, scale: 0.34, variant: 'mist' },
      { branch: 'right', t: 0.04, angle: 58, stem: 10, scale: 0.3, variant: 'sage' },
    ],
  },
  {
    id: 'n',
    x: WORD_X + 576,
    y: WORD_Y,
    branches: [
      { id: 'stem', width: 8.8, taper: 0.16, d: 'M12 104 C15 86 10 66 13 47' },
      { id: 'arch', width: 8.5, taper: 0.17, d: 'M51 104 C53 82 55 60 46 50 C38 41 22 44 14 58 C12 62 12 67 12 72' },
      { id: 'armTwig', kind: 'twig', width: 2.2, d: 'M50 52 C55 45 60 41 67 39' },
    ],
    leaves: [
      { branch: 'arch', t: 0.52, angle: -112, stem: 9, scale: 0.32, variant: 'sage' },
      { branch: 'arch', t: 0.57, angle: -62, stem: 11, scale: 0.42, variant: 'deep' },
      { branch: 'arch', t: 0.22, angle: -15, stem: 10, scale: 0.4, variant: 'sage' },
      { branch: 'arch', t: 0.26, angle: 40, stem: 9, scale: 0.3, variant: 'mist' },
      { branch: 'armTwig', t: 0.95, angle: -42, stem: 8, scale: 0.28, variant: 'mist' },
      { branch: 'stem', t: 0.08, angle: 130, stem: 9, scale: 0.3, variant: 'deep' },
    ],
  },
]

function buildDraft(raw: RawGlyph): GlyphDraft {
  const branches: BranchDraft[] = raw.branches.map((branch) => buildBranch(branch, raw.id))
  const byId = new Map(branches.map((branch) => [branch.id.split(':')[1], branch]))
  const leaves: LeafDraft[] = []

  ;(raw.leaves ?? []).forEach((rawLeaf, index) => {
    const anchorBranch = byId.get(rawLeaf.branch)
    if (!anchorBranch) return
    const { petiole, leaf } = leafFromBranch(raw.id, index, rawLeaf, anchorBranch)
    branches.push(buildBranch(petiole, raw.id))
    leaves.push(leaf)
  })

  return {
    id: raw.id,
    x: raw.x,
    y: raw.y,
    branches,
    leaves,
    buds: raw.buds ?? [],
    isRunner: raw.id === 'runner',
  }
}

const DRAFTS = RAW_GLYPHS.map(buildDraft)
const LETTER_DRAFTS = DRAFTS.filter((draft) => !draft.isRunner)

// 1. Stems grow first, left to right.
for (const draft of DRAFTS) {
  const stems = draft.branches.filter((branch) => branch.kind === 'stem')
  stems.forEach((branch, index) => {
    const finalBranch = branch as FinalBranch
    if (draft.isRunner) {
      finalBranch.delay = T.stemStart
      finalBranch.duration = T.runnerDuration
    } else {
      const glyphIndex = LETTER_DRAFTS.findIndex((item) => item.id === draft.id)
      const ratio = LETTER_DRAFTS.length > 1 ? glyphIndex / (LETTER_DRAFTS.length - 1) : 0
      finalBranch.delay = T.stemLeadIn + ratio * T.stemSpread + index * T.stemStrokeStagger
      finalBranch.duration = T.stemDuration
    }
  })
}

// 2. Twigs and leaf stems grow next, sweeping left to right.
const allTwigs = DRAFTS.flatMap((draft) =>
  draft.branches
    .filter((branch) => branch.kind === 'twig')
    .map((branch) => ({ branch: branch as FinalBranch, x: draft.x + branch.start[0] })),
).sort((a, b) => a.x - b.x)

allTwigs.forEach(({ branch }, index) => {
  const ratio = allTwigs.length > 1 ? index / (allTwigs.length - 1) : 0
  branch.delay = T.twigStart + ratio * T.twigSpread
  branch.duration = T.twigDuration
})

// 3. Leaves unfold last.
const allLeafDrafts = DRAFTS.flatMap((draft) =>
  draft.leaves.map((leaf) => ({ leaf, draft })),
).sort((a, b) => a.draft.x + a.leaf.x - (b.draft.x + b.leaf.x))

allLeafDrafts.forEach(({ leaf }, index) => {
  const ratio = allLeafDrafts.length > 1 ? index / (allLeafDrafts.length - 1) : 0
  ;(leaf as FinalLeaf).delay = T.leafStart + ratio * T.leafSpread
})

export const INTRO_GLYPHS: FinalGlyph[] = DRAFTS.map((draft) => {
  const branches = draft.branches as FinalBranch[]
  const leaves = draft.leaves as FinalLeaf[]
  const branchById = new Map(branches.map((branch) => [branch.id.split(':')[1], branch]))
  const buds: FinalBud[] = draft.buds.map((bud) => {
    const twig = bud.twig ? branchById.get(bud.twig) : undefined
    return {
      cx: bud.cx,
      cy: bud.cy,
      r: bud.r,
      delay: twig ? twig.delay + twig.duration * 0.8 : T.twigStart,
    }
  })
  return {
    id: draft.id,
    x: draft.x,
    y: draft.y,
    branches,
    leaves,
    buds,
  }
})

export const INTRO_CUES = {
  stems: INTRO_GLYPHS.flatMap((glyph) =>
    glyph.branches
      .filter((branch) => branch.kind === 'stem')
      .map((branch) => ({ time: branch.delay, weight: branch.width / 10, duration: branch.duration })),
  ).sort((a, b) => a.time - b.time),
  twigs: allTwigs.map(({ branch }) => ({ time: branch.delay, weight: branch.width / 2.5 })).sort((a, b) => a.time - b.time),
  leaves: allLeafDrafts
    .map(({ leaf }) => ({ time: (leaf as FinalLeaf).delay, scale: leaf.scale }))
    .sort((a, b) => a.time - b.time),
  quoteAt: T.quoteAt,
  dropAt: T.dropAt,
  doneMs: T.doneMs,
}
