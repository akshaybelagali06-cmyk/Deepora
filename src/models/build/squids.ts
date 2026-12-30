import { KIND, hash, lerp, mix, noise2, smooth } from '../kit'
import type { MeshBuilder, Skin, Vec3 } from '../kit'
import { INK } from '../palette'
import { cloak } from './cephalopods'
import { eyes, sectionAt } from './fish'

const TAU = Math.PI * 2
type Row = readonly [number, number, number, number]

interface SquidPlan {
  /** Mantle from the collar back to the tip: x, top, bottom, half width. */
  mantle: readonly Row[]
  head: readonly Row[]
  color: Vec3
  spot: Vec3
  /** Share of skin covered with colour cells. */
  spots?: number
  kind?: number
  alpha?: number
  fin: { from: number; to: number; width: number; peak?: number; y?: number }
  eye: { at: Vec3; radius: number; iris: Vec3; pupil?: number }
  /** Extra parts at the end of some arms, such as lights. */
  ends?: {
    arms: readonly number[]
    draw: (at: (t: number) => Vec3, loose: Partial<Skin>) => void
  }
  /** This arm can lose its end, which is part 1. */
  loses?: number
  arms: {
    length: number
    radius: number
    spread: number
    suckers?: number
    tip?: number
  }
  tentacles?: { length: number; radius: number; club: number }
  web?: number
}

/** Head and arms point along +x; the mantle and fins trail behind. */
export function squid(b: MeshBuilder, p: SquidPlan): void {
  const kind = p.kind ?? KIND.smooth
  const amount = p.spots ?? 0.5
  const skin = (dark = 0): Skin => ({
    color: (u, up) => {
      const cell = noise2(u * 90, up * 16)
      return mix(
        mix(p.color, p.spot, dark),
        p.spot,
        smooth(1 - amount, 1.12 - amount, cell) * (0.75 + 0.25 * up),
      )
    },
    kind,
    alpha: p.alpha ?? 1,
    wet: 0.75,
    thin: 0.35,
  })
  b.body(p.mantle, { ...skin(), pulse: (u) => smooth(1, 0.5, u) }, { nu: 96, nv: 44 })
  b.body(p.head, skin(0.15), { nu: 34, nv: 36 })
  const tailX = p.mantle[p.mantle.length - 1][0]
  // The funnel steers every jet.
  b.tube(
    [
      [p.mantle[0][0] - 0.01, p.mantle[0][2] * 0.75, 0],
      [p.mantle[0][0] + 0.05, p.mantle[0][2] * 1.02, 0],
      [p.mantle[0][0] + 0.085, p.mantle[0][2] * 1.05, 0],
    ],
    (u) => lerp(-p.mantle[0][2] * 0.38, -p.mantle[0][2] * 0.22, u),
    { ...skin(0.2), color: mix(p.color, p.spot, 0.3) },
    10,
    14,
  )

  const { from, to, width, peak = 0.45, y = 0.25 } = p.fin
  for (const s of [-1, 1]) {
    b.surface(
      40,
      12,
      (u, v) => {
        const x = lerp(from, to, u)
        const t = Math.min(
          Math.max((x - p.mantle[0][0]) / (tailX - p.mantle[0][0]), 0),
          1,
        )
        const row = p.mantle[Math.round(t * (p.mantle.length - 1))]
        const shape =
          u < peak
            ? Math.sin((u / peak) * Math.PI * 0.5) ** 0.7
            : Math.cos(((u - peak) / (1 - peak)) * Math.PI * 0.5) ** 0.8
        const root = row[3] * 0.55 * (1 - smooth(0.75, 1, u))
        return [x - 0.12 * width * v * v, row[1] * y, s * (root + v * width * shape)]
      },
      {
        ...skin(0.1),
        thin: (_, v) => 0.4 + 0.5 * v,
        flap: (_, v) => v ** 1.4,
        phase: (u) => u * 4.2,
      },
    )
  }

  const front = p.head[0][0]
  const crown = (p.head[0][1] - p.head[0][2]) / 2
  for (let i = 0; i < 8; i += 1) {
    const a = ((i + 0.5) / 8) * TAU
    const cy = Math.sin(a)
    const cz = Math.cos(a)
    const l = p.arms.length * (0.86 + 0.14 * hash(i + 3))
    const out = p.arms.spread
    const curl = 0.12 * Math.sin(i * 2.3)
    const at = (t: number): Vec3 => {
      const r = crown * 0.75 + out * Math.sin(t * 2.4) * l
      return [front - 0.015 + t * l, cy * r + curl * t * t * l, cz * r]
    }
    const loose = (u: number) => 0.9 * u * u
    if (p.ends?.arms.includes(i)) p.ends.draw(at, { sway: 0.9, phase: i * 1.3 + 2.5 })
    const cuts = p.loses === i ? [0, 0.62, 1] : [0, 1]
    for (let piece = 1; piece < cuts.length; piece += 1) {
      const start = cuts[piece - 1]
      const span = cuts[piece] - start
      const along = (u: number) => start + span * u
      const radius = (u: number) =>
        p.arms.radius * (1 - u) ** 0.8 +
        0.0016 +
        (p.arms.tip ?? 0) * smooth(0.93, 0.98, u)
      b.tube(
        Array.from({ length: 8 }, (_, k) => at(along(k / 7))),
        (u) => radius(along(u)),
        {
          ...skin(0.25),
          color: (u) =>
            mix(
              mix(p.color, p.spot, 0.35),
              INK.lens,
              p.arms.tip ? smooth(0.93, 0.96, along(u)) : 0,
            ),
          sway: (u) => loose(along(u)),
          phase: (u) => i * 1.3 + along(u) * 2.5,
          glow: (u) => (p.arms.tip ? smooth(0.93, 0.96, along(u)) : 0),
          order: piece === 2 ? 0 : i / 8,
          part: piece === 2 ? 1 : 0,
        },
        40,
        9,
      )
    }
    const count = p.arms.suckers ?? 12
    for (let k = 0; k < count; k += 1) {
      const t = lerp(0.12, 0.86, k / count)
      const part = p.loses === i && t > 0.62 ? 1 : 0
      const [x, yy, zz] = at(t)
      const r = p.arms.radius * (1 - t) ** 0.8
      for (const side of [-1, 1]) {
        b.ball(
          [
            x,
            yy - cy * r * 0.85 + side * cz * r * 0.45,
            zz - cz * r * 0.85 - side * cy * r * 0.45,
          ],
          [r * 0.34, r * 0.34, r * 0.34],
          {
            color: mix(p.color, INK.pale, 0.6),
            wet: 0.9,
            part,
            sway: loose(t),
            phase: i * 1.3 + t * 2.5,
            alpha: p.alpha === undefined ? 1 : 0.7,
            kind: p.alpha === undefined ? KIND.smooth : kind,
          },
          4,
          6,
        )
      }
    }
  }
  const { web } = p
  if (web) {
    b.surface(
      12,
      96,
      (u, v) => {
        const a = v * TAU
        const between = Math.sin(v * 8 * Math.PI) ** 2
        const t = u * web * (0.55 + 0.45 * between)
        const r = crown * 0.75 + p.arms.spread * Math.sin(t * 2.4) * p.arms.length
        return [front - 0.015 + t * p.arms.length, Math.sin(a) * r, Math.cos(a) * r]
      },
      { ...skin(0.4), sway: (u) => 0.3 * u * u },
      true,
    )
  }
  if (p.tentacles) {
    const { length, radius, club } = p.tentacles
    for (const s of [-1, 1]) {
      const path: Vec3[] = [
        [front - 0.02, -crown * 0.3, s * crown * 0.55],
        [front + length * 0.3, -crown * 0.9, s * (crown + length * 0.05)],
        [front + length * 0.62, -crown * 0.4, s * (crown + length * 0.1)],
        [front + length * 0.88, -crown * 1.5, s * (crown + length * 0.07)],
        [front + length, -crown * 1.2, s * (crown + length * 0.03)],
      ]
      b.tube(
        path,
        (u) =>
          radius * (1 - 0.35 * u) + club * smooth(0.8, 0.88, u) * smooth(1.03, 0.9, u),
        {
          ...skin(0.1),
          color: mix(p.color, INK.pale, 0.35),
          sway: (u) => u,
          phase: (u) => u * 3 + s,
        },
        70,
        8,
      )
    }
  }
  eyes(b, p.eye.at, p.eye.radius, p.eye.iris, mix(p.spot, INK.black, 0.3), {
    pupil: p.eye.pupil ?? 0.55,
  })
}

/** Tiny light organs scattered under the body. */
function sparks(
  b: MeshBuilder,
  count: number,
  rows: readonly Row[],
  radius: number,
): void {
  for (let i = 0; i < count; i += 1) {
    const t = hash(i * 3.1 + 1)
    const k = Math.min(Math.floor(t * (rows.length - 1)), rows.length - 2)
    const f = t * (rows.length - 1) - k
    const row = rows[k].map((n, j) => lerp(n, rows[k + 1][j], f))
    const a = Math.PI * lerp(1.06, 1.94, hash(i * 7.7 + 2))
    b.ball(
      [
        row[0],
        (row[1] + row[2]) / 2 + (Math.sin(a) * (row[1] - row[2])) / 2,
        Math.cos(a) * row[3],
      ],
      [radius, radius, radius],
      { color: INK.lens, wet: 1, glow: 0.8, order: t },
      4,
      6,
    )
  }
}

export function fireflySquid(b: MeshBuilder): void {
  const mantle: Row[] = [
    [0.12, 0.082, -0.082, 0.085],
    [0.06, 0.088, -0.088, 0.092],
    [-0.1, 0.085, -0.085, 0.088],
    [-0.27, 0.058, -0.058, 0.06],
    [-0.42, 0.02, -0.02, 0.02],
    [-0.5, 0.004, -0.004, 0.004],
  ]
  squid(b, {
    mantle,
    head: [
      [0.24, 0.045, -0.045, 0.048],
      [0.2, 0.066, -0.066, 0.082],
      [0.14, 0.07, -0.07, 0.08],
      [0.09, 0.06, -0.06, 0.062],
    ],
    color: INK.squidPale,
    spot: INK.squidRed,
    spots: 0.55,
    fin: { from: -0.14, to: -0.47, width: 0.2, peak: 0.4 },
    eye: { at: [0.185, 0.008, 0.068], radius: 0.033, iris: INK.eyeSilver, pupil: 0.62 },
    arms: { length: 0.3, radius: 0.017, spread: 0.2, suckers: 9 },
    tentacles: { length: 0.42, radius: 0.007, club: 0.005 },
    // Three strong lights sit at the tips of one pair of arms.
    ends: {
      arms: [4, 7],
      draw: (at, loose) => {
        for (const t of [0.88, 0.95, 1.02]) {
          b.ball(at(t), [0.0095, 0.0085, 0.0085], {
            ...loose,
            color: INK.lens,
            wet: 1,
            glow: 1,
            order: 0.05,
          })
        }
      },
    },
  })
  sparks(b, 120, mantle, 0.0045)
}

export function giantSquid(b: MeshBuilder): void {
  squid(b, {
    mantle: [
      [0.02, 0.058, -0.058, 0.06],
      [-0.03, 0.066, -0.066, 0.068],
      [-0.15, 0.064, -0.064, 0.066],
      [-0.3, 0.046, -0.046, 0.048],
      [-0.42, 0.02, -0.02, 0.021],
      [-0.5, 0.003, -0.003, 0.003],
    ],
    head: [
      [0.12, 0.04, -0.04, 0.042],
      [0.09, 0.05, -0.05, 0.056],
      [0.04, 0.05, -0.05, 0.054],
      [0, 0.044, -0.044, 0.046],
    ],
    color: INK.giantSquid,
    spot: INK.squidDark,
    spots: 0.35,
    fin: { from: -0.32, to: -0.49, width: 0.075, peak: 0.4 },
    eye: {
      at: [0.068, 0.004, 0.049],
      radius: 0.0235,
      iris: INK.eyeSilver,
      pupil: 0.66,
    },
    arms: { length: 0.36, radius: 0.0165, spread: 0.16, suckers: 26 },
    tentacles: { length: 0.72, radius: 0.0065, club: 0.0075 },
  })
}

export function colossalSquid(b: MeshBuilder): void {
  const mantle: Row[] = [
    [0.1, 0.1, -0.1, 0.105],
    [0.04, 0.115, -0.115, 0.12],
    [-0.12, 0.112, -0.112, 0.118],
    [-0.28, 0.08, -0.08, 0.084],
    [-0.42, 0.034, -0.034, 0.036],
    [-0.5, 0.004, -0.004, 0.004],
  ]
  // Organs first: the clear skin is drawn over them.
  b.ball([-0.02, 0.0, 0], [0.12, 0.04, 0.036], { color: INK.gland, wet: 0.9 }, 20, 20)
  b.tube(
    [
      [-0.12, 0, 0],
      [-0.3, 0.012, 0],
      [-0.45, 0.004, 0],
    ],
    (u) => 0.008 * (1 - 0.6 * u),
    { color: INK.gland, wet: 0.9 },
    20,
    8,
  )
  squid(b, {
    mantle,
    head: [
      [0.22, 0.045, -0.045, 0.05],
      [0.18, 0.066, -0.066, 0.076],
      [0.12, 0.07, -0.07, 0.078],
      [0.07, 0.065, -0.065, 0.07],
    ],
    color: INK.glass,
    spot: INK.glassSpot,
    spots: 0.34,
    kind: KIND.jelly,
    alpha: 0.2,
    fin: { from: -0.2, to: -0.49, width: 0.13, peak: 0.45 },
    eye: { at: [0.16, 0.004, 0.066], radius: 0.028, iris: INK.eyeSilver, pupil: 0.62 },
    arms: { length: 0.32, radius: 0.0165, spread: 0.24, suckers: 10 },
    tentacles: { length: 0.46, radius: 0.0065, club: 0.006 },
  })
  // Hooks that turn on their stalks.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i += 1) {
      const x = 0.6 + i * 0.009
      b.tube(
        [
          [x, -0.065, s * 0.065],
          [x + 0.004, -0.075, s * 0.063],
          [x - 0.002, -0.081, s * 0.062],
        ],
        (u) => 0.0018 * (1 - u * 0.8),
        { color: INK.gland, wet: 1, sway: 0.9, phase: 2.6 + s },
        6,
        5,
      )
    }
  }
}

export function glassSquid(b: MeshBuilder): void {
  const mantle: Row[] = [
    [0.2, 0.1, -0.1, 0.1],
    [0.12, 0.16, -0.16, 0.16],
    [-0.02, 0.19, -0.19, 0.19],
    [-0.2, 0.165, -0.165, 0.165],
    [-0.36, 0.08, -0.08, 0.08],
    [-0.5, 0.008, -0.008, 0.008],
  ]
  // The digestive gland always hangs upright, whichever way the body tilts.
  b.ball([0.1, -0.01, 0], [0.024, 0.085, 0.024], { color: INK.gland, wet: 1 }, 24, 18)
  b.tube(
    [
      [0.1, -0.09, 0],
      [0, -0.11, 0],
      [-0.2, -0.07, 0],
      [-0.44, 0, 0],
    ],
    (u) => 0.0055 * (1 - 0.6 * u),
    { color: INK.pale, wet: 0.9 },
    30,
    7,
  )
  squid(b, {
    mantle,
    head: [
      [0.33, 0.032, -0.032, 0.034],
      [0.29, 0.05, -0.05, 0.056],
      [0.24, 0.056, -0.056, 0.06],
      [0.17, 0.075, -0.075, 0.075],
    ],
    color: INK.glass,
    spot: INK.glassSpot,
    spots: 0.24,
    kind: KIND.jelly,
    alpha: 0.1,
    fin: { from: -0.36, to: -0.5, width: 0.08, peak: 0.45 },
    eye: { at: [0.275, 0, 0.062], radius: 0.032, iris: INK.eyeGold, pupil: 0.5 },
    arms: { length: 0.17, radius: 0.0105, spread: 0.3, suckers: 6 },
    tentacles: { length: 0.3, radius: 0.0045, club: 0.004 },
  })
}

export function ramsHornSquid(b: MeshBuilder): void {
  // Filmed alive with its head and arms pointing up.
  b.at([0, 0, 0], [0, 0, Math.PI / 2], 1, () => {
    const mantle: Row[] = [
      [0.12, 0.105, -0.105, 0.108],
      [0.02, 0.128, -0.128, 0.13],
      [-0.16, 0.136, -0.136, 0.138],
      [-0.33, 0.13, -0.13, 0.132],
      [-0.42, 0.09, -0.09, 0.09],
      [-0.445, 0.02, -0.02, 0.02],
    ]
    squid(b, {
      mantle,
      head: [
        [0.24, 0.05, -0.05, 0.055],
        [0.2, 0.074, -0.074, 0.09],
        [0.15, 0.08, -0.08, 0.092],
        [0.1, 0.075, -0.075, 0.08],
      ],
      color: INK.squidPale,
      spot: INK.squidRed,
      spots: 0.42,
      fin: { from: -0.35, to: -0.45, width: 0.12, peak: 0.5, y: 0 },
      eye: { at: [0.18, 0.0, 0.078], radius: 0.036, iris: INK.eyeSilver, pupil: 0.6 },
      arms: { length: 0.17, radius: 0.02, spread: 0.22, suckers: 6 },
      tentacles: { length: 0.3, radius: 0.007, club: 0.005 },
    })
    // A coiled, chambered shell shows as a pale ring at the back.
    b.tube(
      Array.from({ length: 34 }, (_, i): Vec3 => {
        const a = (i / 33) * TAU * 1.9
        const r = 0.05 + 0.05 * (i / 33)
        return [-0.29 + Math.cos(a) * r, Math.sin(a) * r, 0.128 - 0.3 * r * r]
      }),
      (u) => 0.007 + 0.011 * u,
      {
        color: mix(INK.squidPale, INK.white, 0.35),
        kind: KIND.shell,
        wet: 0.7,
        thin: 0.6,
      },
      90,
      10,
    )
    b.ball([-0.45, 0, 0], [0.012, 0.024, 0.024], { color: INK.lens, glow: 1, wet: 1 })
  })
}

export function octopusSquid(b: MeshBuilder): void {
  squid(b, {
    mantle: [
      [0.08, 0.082, -0.082, 0.088],
      [0.02, 0.098, -0.098, 0.105],
      [-0.14, 0.1, -0.1, 0.106],
      [-0.3, 0.07, -0.07, 0.074],
      [-0.42, 0.032, -0.032, 0.034],
      [-0.5, 0.004, -0.004, 0.004],
    ],
    head: [
      [0.2, 0.05, -0.05, 0.055],
      [0.16, 0.07, -0.07, 0.08],
      [0.1, 0.072, -0.072, 0.08],
      [0.05, 0.064, -0.064, 0.07],
    ],
    color: INK.squidRed,
    spot: INK.squidDark,
    spots: 0.45,
    // The fins run along almost the whole body, like a skate's wings.
    fin: { from: 0.04, to: -0.49, width: 0.24, peak: 0.42 },
    eye: { at: [0.135, 0.01, 0.068], radius: 0.029, iris: INK.eyeSilver, pupil: 0.62 },
    arms: { length: 0.32, radius: 0.0175, spread: 0.26, suckers: 14, tip: 0.0055 },
    loses: 7,
  })
}

export function taningia(b: MeshBuilder): void {
  squid(b, {
    mantle: [
      [0.06, 0.088, -0.088, 0.096],
      [0, 0.108, -0.108, 0.118],
      [-0.16, 0.108, -0.108, 0.12],
      [-0.32, 0.072, -0.072, 0.08],
      [-0.43, 0.032, -0.032, 0.036],
      [-0.5, 0.004, -0.004, 0.004],
    ],
    head: [
      [0.19, 0.06, -0.06, 0.066],
      [0.15, 0.078, -0.078, 0.09],
      [0.09, 0.08, -0.08, 0.09],
      [0.04, 0.072, -0.072, 0.08],
    ],
    color: INK.taningia,
    spot: INK.squidDark,
    spots: 0.4,
    fin: { from: 0.05, to: -0.49, width: 0.31, peak: 0.4 },
    eye: { at: [0.125, 0.012, 0.078], radius: 0.031, iris: INK.eyeSilver, pupil: 0.66 },
    arms: { length: 0.32, radius: 0.021, spread: 0.22, suckers: 16 },
    web: 0.4,
    // Two lemon-sized lights with black lids sit at the ends of two arms.
    ends: {
      arms: [0, 3],
      draw: (at, loose) => {
        const [x, y, z] = at(1)
        b.ball(
          [x + 0.012, y, z],
          [0.026, 0.017, 0.017],
          { ...loose, color: INK.lens, wet: 1, glow: 1, order: 0 },
          14,
          16,
        )
        b.ball(
          [x - 0.003, y, z],
          [0.02, 0.0195, 0.0195],
          { ...loose, color: INK.black, wet: 0.8 },
          12,
          14,
        )
      },
    },
  })
}

interface OctopusPlan {
  color: Vec3
  dark: Vec3
  mantle: readonly Row[]
  /** How far arms reach and how high the web sits. */
  reach: number
  web: number
  thickness: number
  suckers: number
  eye: { at: Vec3; radius: number; iris: Vec3 }
  rings?: boolean
  alpha?: number
}

/** A seabed octopus: arms spread over the ground, mantle tilted back. */
function octopus(b: MeshBuilder, p: OctopusPlan): void {
  const skin: Skin = {
    color: (u, up) => mix(p.color, p.dark, 0.6 * noise2(u * 26, up * 7)),
    kind: KIND.wrinkled,
    wet: 0.7,
    thin: 0.25,
    pulse: (u) => smooth(0.05, 0.3, u) * smooth(1, 0.6, u),
  }
  b.body(p.mantle, skin, {
    nu: 70,
    nv: 40,
    relief: (u, up) => 0.03 * noise2(u * 18, up * 6),
  })
  b.at([0.12, -0.02, 0], [0, 0, Math.PI / 2], 1, () =>
    cloak(b, {
      arms: 8,
      profile: (u) => [
        0.07 - 0.13 * smooth(0, 0.28, u) + 0.012 * Math.sin(u * 12),
        0.045 + p.reach * u,
      ],
      web: p.web,
      outer: p.color,
      inner: mix(p.color, INK.pale, 0.4),
      thickness: p.thickness,
      offset: TAU / 16,
      sway: 0.5,
      suckers: p.suckers,
      curl: 0.6,
      thin: 0.4,
    }),
  )
  eyes(b, p.eye.at, p.eye.radius, p.eye.iris, p.dark, {
    pupil: 0.5,
    gaze: [0.3, 0.35, 1],
  })
  // The breathing tube.
  b.tube(
    [
      [0.06, 0.01, 0.055],
      [0.09, 0.02, 0.085],
      [0.115, 0.025, 0.1],
    ],
    (u) => 0.02 - 0.006 * u,
    { ...skin, color: p.color, pulse: 0 },
    8,
    12,
  )
}

export function blueRingedOctopus(b: MeshBuilder): void {
  const mantle: Row[] = [
    [0.17, 0.035, -0.03, 0.04],
    [0.13, 0.1, -0.05, 0.075],
    [0.05, 0.125, -0.045, 0.082],
    [-0.08, 0.15, -0.03, 0.095],
    [-0.2, 0.12, -0.02, 0.078],
    [-0.29, 0.06, 0.02, 0.02],
  ]
  octopus(b, {
    color: INK.ringSkin,
    dark: mix(INK.ringSkin, INK.gland, 0.6),
    mantle,
    reach: 0.4,
    web: 0.32,
    thickness: 0.03,
    suckers: 16,
    eye: { at: [0.12, 0.088, 0.055], radius: 0.022, iris: INK.eyeGold },
  })
  // Rings on mantle and arms: dark patch, electric blue circle.
  const ring = (at: Vec3, normal: Vec3, r: number, order: number) => {
    b.at(at, [-Math.atan2(normal[1], normal[2]), 0, 0], 1, () => {
      b.ball(
        [0, 0, -r * 0.12],
        [r * 1.25, r * 1.25, r * 0.18],
        { color: INK.gland, wet: 0.6 },
        8,
        16,
      )
      b.tube(
        Array.from({ length: 13 }, (_, i): Vec3 => [
          Math.cos((i / 12) * TAU) * r,
          Math.sin((i / 12) * TAU) * r,
          r * 0.05,
        ]),
        () => r * 0.17,
        { color: INK.ringBlue, wet: 0.7, glow: 1, order },
        22,
        6,
      )
    })
  }
  for (let i = 0; i < 16; i += 1) {
    const u = lerp(-0.2, 0.08, hash(i + 2))
    const a = lerp(0.15, 0.85, hash(i * 5 + 1)) * Math.PI
    const [, top, bottom, w] = sectionAt(mantle, u)
    const half = (top - bottom) / 2
    ring(
      [u, (top + bottom) / 2 + Math.sin(a) * half * 1.02, Math.cos(a) * w * 1.02],
      [0, Math.sin(a), Math.cos(a)],
      0.0125 + 0.005 * hash(i),
      i / 16,
    )
  }
  for (let arm = 0; arm < 8; arm += 1) {
    const a = TAU / 16 + (arm / 8) * TAU
    for (let k = 0; k < 4; k += 1) {
      const r = 0.12 + k * 0.075
      const reach = (r - 0.045) / 0.4
      const bend = 0.6 * reach ** 2 * Math.sin(arm * 2.4)
      ring(
        [
          0.12 - Math.cos(a + bend) * r,
          0.052 -
            0.13 * smooth(0, 0.28, reach) +
            0.012 * Math.sin(reach * 12) +
            0.03 * (1 - reach) ** 0.75,
          Math.sin(a + bend) * r,
        ],
        [0, 1, 0.01],
        0.0115 - k * 0.0014,
        0.3 + k * 0.15,
      )
    }
  }
}

export function pearlOctopus(b: MeshBuilder): void {
  octopus(b, {
    color: INK.pearl,
    dark: mix(INK.pearl, INK.squidDark, 0.5),
    mantle: [
      [0.17, 0.05, -0.02, 0.05],
      [0.12, 0.13, -0.04, 0.1],
      [0.02, 0.18, -0.03, 0.125],
      [-0.12, 0.21, -0.015, 0.14],
      [-0.25, 0.17, 0, 0.11],
      [-0.34, 0.08, 0.04, 0.02],
    ],
    reach: 0.36,
    web: 0.5,
    thickness: 0.034,
    suckers: 16,
    eye: { at: [0.125, 0.092, 0.078], radius: 0.029, iris: INK.eyeDark },
  })
  // Eggs under the arms, each on its own stalk.
  for (let i = 0; i < 26; i += 1) {
    const a = hash(i * 3) * TAU
    const r = 0.05 + 0.1 * hash(i * 7 + 1)
    b.ball(
      [0.12 + Math.cos(a) * r, -0.085, Math.sin(a) * r],
      [0.012, 0.03, 0.012],
      { color: INK.casper, wet: 0.9, thin: 0.7 },
      10,
      10,
    )
  }
}

export function casperOctopus(b: MeshBuilder): void {
  octopus(b, {
    color: INK.casper,
    dark: mix(INK.casper, INK.pearl, 0.3),
    mantle: [
      [0.17, 0.045, -0.02, 0.045],
      [0.12, 0.12, -0.04, 0.09],
      [0.02, 0.15, -0.035, 0.1],
      [-0.1, 0.165, -0.02, 0.11],
      [-0.21, 0.13, 0, 0.085],
      [-0.29, 0.07, 0.03, 0.02],
    ],
    reach: 0.4,
    web: 0.3,
    thickness: 0.026,
    suckers: 15,
    eye: { at: [0.12, 0.088, 0.07], radius: 0.024, iris: INK.eyeDark },
  })
}

export function dumboOctopus(b: MeshBuilder): void {
  // Built along x, then tipped up so the arms hang below.
  b.at([0, 0.02, 0], [0, 0, Math.PI / 2 - 0.35], 1, () => {
    b.body(
      [
        [0.42, 0.01, -0.01, 0.01],
        [0.39, 0.09, -0.09, 0.1],
        [0.28, 0.135, -0.135, 0.155],
        [0.16, 0.14, -0.14, 0.16],
        [0.05, 0.125, -0.13, 0.14],
        [-0.04, 0.1, -0.1, 0.11],
      ],
      {
        color: (u, up) => mix(INK.dumbo, INK.pale, 0.3 * noise2(u * 8, up * 3)),
        kind: KIND.wrinkled,
        wet: 0.8,
        thin: 0.35,
        pulse: 0.3,
      },
      { nu: 60, nv: 44 },
    )
    for (const s of [-1, 1]) {
      b.surface(
        24,
        18,
        (u, v) => {
          // Rounded paddles, like the ears they are named for.
          const w = 0.27 * u
          const chord =
            0.17 * Math.sin(Math.PI * (0.16 + 0.8 * u)) ** 0.6 * (1 - u ** 7) ** 0.6
          return [
            0.27 + 0.05 * u + (0.5 - v) * chord,
            0.02 + 0.03 * Math.sin(v * Math.PI) * u,
            s * (0.12 + w),
          ]
        },
        {
          color: (u) => mix(INK.dumbo, INK.pale, 0.2 * u),
          kind: KIND.wrinkled,
          wet: 0.8,
          thin: 0.7,
          flap: (u) => u ** 1.2,
          phase: (_, v) => v * 1.2,
        },
      )
    }
    eyes(b, [0.1, 0.06, 0.128], 0.033, INK.eyeDark, INK.dumbo, { pupil: 0.62 })
    cloak(b, {
      arms: 8,
      profile: (u) => [0.0 - 0.42 * u, 0.11 + 0.17 * Math.sin(u * 2.1) + 0.05 * u],
      web: 0.86,
      outer: INK.dumbo,
      inner: mix(INK.dumbo, INK.pale, 0.35),
      thickness: 0.018,
      offset: TAU / 16,
      sway: 0.7,
      suckers: 12,
      cirri: 12,
      thin: 0.7,
    })
  })
}
