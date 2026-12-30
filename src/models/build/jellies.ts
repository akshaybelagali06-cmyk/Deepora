import { KIND, hash, lerp, mix, noise2, smooth } from '../kit'
import type { MeshBuilder, Skin, Vec3 } from '../kit'
import { INK } from '../palette'

const TAU = Math.PI * 2
type BellRow = readonly [number, number]

interface JellyPlan {
  /** Outer bell from the top down: radius, height. */
  bell: readonly BellRow[]
  color: Vec3
  edge?: Vec3
  alpha: number
  lobes?: number
  lobe?: number
  ribs?: number
  rib?: number
  tentacles?: {
    count: number
    length: number
    radius: number
    color: Vec3
    tip?: Vec3
    vary?: number
    glow?: number
  }
  arms?: {
    count: number
    length: number
    width: number
    color: Vec3
    frill: number
    thick?: number
  }
  /** Solid jelly inside the bell. */
  core?: { rows: readonly BellRow[]; color: Vec3; alpha: number }
}

const last = <T>(list: readonly T[]) => list[list.length - 1]

/** Bell, fringe and mouth arms. Everything at the rim moves with the pump. */
export function jelly(b: MeshBuilder, p: JellyPlan): void {
  const [rimR, rimY] = last(p.bell)
  const edge = p.edge ?? p.color
  if (p.core) {
    b.bell(
      p.core.rows,
      {
        color: p.core.color,
        kind: KIND.jelly,
        alpha: p.core.alpha,
        wet: 0.9,
        pulse: (u) => 0.4 * u,
      },
      { nu: 24, nv: 48 },
    )
  }
  if (p.arms) {
    const { count, length, width, color, frill, thick = 0.25 } = p.arms
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * TAU + 0.4
      const r = Math.min(rimR * 0.16, 0.05)
      const drift = (t: number): Vec3 => [
        Math.cos(a) * (r + 0.05 * t * length) +
          0.035 * length * Math.sin(t * 5 + i * 2),
        rimY + (last(p.bell)[1] - p.bell[0][1]) * -0.35 - t * length,
        Math.sin(a) * (r + 0.05 * t * length) + 0.035 * length * Math.cos(t * 4.3 + i),
      ]
      b.surface(
        110,
        10,
        (u, v) => {
          const [x, y, z] = drift(u)
          const s = v * 2 - 1
          const w =
            width *
            (0.35 + 0.65 * Math.sin(Math.min(u * 2.4 + 0.25, 1.9))) *
            (1 - 0.75 * u)
          const wave =
            frill * w * Math.sin(u * length * 34 + i * 2 + s * 2) * Math.abs(s)
          // Ribbons fold around their own middle line.
          const fold = Math.cos(s * 1.3) * w * thick
          return [
            x + Math.cos(a + 1.57) * s * w + Math.cos(a) * (wave + fold),
            y + 0.25 * wave,
            z + Math.sin(a + 1.57) * s * w + Math.sin(a) * (wave + fold),
          ]
        },
        {
          color: (u, v) => mix(color, INK.black, 0.25 * noise2(u * 40, v * 6)),
          kind: KIND.jelly,
          alpha: (u) => 0.8 - 0.3 * u,
          wet: 0.8,
          thin: 0.7,
          sway: (u) => 0.25 + 1.3 * u,
          phase: (u) => u * 5 + i,
        },
      )
    }
  }
  if (p.tentacles) {
    const { count, length, radius, color, tip, vary = 0.4, glow = 0 } = p.tentacles
    for (let i = 0; i < count; i += 1) {
      const a = ((i + 0.5) / count) * TAU
      const l = length * (1 - vary * hash(i * 3.7))
      const lean = 0.12 * (hash(i * 9.1) - 0.2)
      const at = (t: number): Vec3 => [
        Math.cos(a) * rimR * (1 + lean * t) + 0.02 * l * Math.sin(t * 6 + i),
        rimY - t * l,
        Math.sin(a) * rimR * (1 + lean * t) + 0.02 * l * Math.cos(t * 5 + i * 1.7),
      ]
      b.tube(
        Array.from({ length: 8 }, (_, k) => at(k / 7)),
        (u) => radius * (1 - 0.75 * u) + 0.0006,
        {
          color: tip ? (u) => mix(color, tip, smooth(0.6, 0.9, u)) : color,
          kind: KIND.jelly,
          alpha: 0.75,
          wet: 0.8,
          sway: (u) => 1.6 * u,
          phase: (u) => u * 5 + a * 2,
          pulse: (u) => 1 - 0.6 * u,
          glow: (u) => glow * (0.35 + 0.65 * u),
          order: i / count,
        },
        Math.max(16, Math.round(26 * Math.min(l, 1.6))),
        5,
      )
    }
  }
  const under: BellRow[] = p.bell.map(([r, y]) => [
    r * 0.94,
    y - 0.035 * (p.bell[0][1] - rimY + 0.1),
  ])
  for (const [rows, alpha] of [
    [under, p.alpha * 0.8],
    [p.bell, p.alpha],
  ] as const) {
    b.bell(
      rows,
      {
        color: (u, v) =>
          mix(
            mix(p.color, edge, smooth(0.55, 1, u)),
            INK.black,
            0.18 * noise2(u * 14, Math.abs(v - 0.5) * 60),
          ),
        kind: KIND.jelly,
        alpha: (u) => alpha * (0.75 + 0.5 * u),
        wet: 0.95,
        pulse: (u) => u ** 1.7,
      },
      { nu: 44, nv: 96, lobes: p.lobes, lobe: p.lobe, ribs: p.ribs, rib: p.rib },
    )
  }
}

/** Lines that run from the crown to the rim, such as canals. */
function canals(
  b: MeshBuilder,
  rows: readonly BellRow[],
  count: number,
  radius: number,
  skin: Skin,
  from = 0.12,
): void {
  const at = (u: number): readonly [number, number] => {
    const x = u * (rows.length - 1)
    const i = Math.min(Math.floor(x), rows.length - 2)
    return [
      lerp(rows[i][0], rows[i + 1][0], x - i),
      lerp(rows[i][1], rows[i + 1][1], x - i),
    ]
  }
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * TAU
    b.tube(
      Array.from({ length: 7 }, (_, k): Vec3 => {
        const [r, y] = at(lerp(from, 0.99, k / 6))
        return [Math.cos(a) * r * 0.97, y - 0.006, Math.sin(a) * r * 0.97]
      }),
      () => radius,
      { ...skin, pulse: (u) => lerp(from, 1, u) ** 1.7 },
      20,
      5,
    )
  }
}

export function moonJelly(b: MeshBuilder): void {
  const bell: BellRow[] = [
    [0, 0.17],
    [0.14, 0.162],
    [0.28, 0.125],
    [0.38, 0.06],
    [0.43, -0.02],
    [0.42, -0.06],
  ]
  // Four horseshoe-shaped organs, its best known mark.
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + 0.78
    b.tube(
      Array.from({ length: 11 }, (_, k): Vec3 => {
        const t = lerp(-2.35, 2.35, k / 10)
        const x = 0.115 + Math.cos(t + Math.PI) * 0.062
        const z = Math.sin(t) * 0.066
        return [
          Math.cos(a) * x - Math.sin(a) * z,
          0.098,
          Math.sin(a) * x + Math.cos(a) * z,
        ]
      }),
      () => 0.0135,
      { color: INK.moonOrgan, kind: KIND.jelly, alpha: 0.75, wet: 0.8, pulse: 0.15 },
      40,
      8,
    )
  }
  canals(b, bell, 32, 0.0022, { color: INK.moon, kind: KIND.jelly, alpha: 0.5 }, 0.35)
  jelly(b, {
    bell,
    color: INK.moon,
    alpha: 0.17,
    lobes: 8,
    lobe: 0.012,
    tentacles: { count: 120, length: 0.13, radius: 0.0022, color: INK.moon, vary: 0.5 },
    arms: { count: 4, length: 0.4, width: 0.05, color: INK.moon, frill: 0.5 },
  })
}

export function lionsMane(b: MeshBuilder): void {
  jelly(b, {
    bell: [
      [0, 0.45],
      [0.12, 0.44],
      [0.23, 0.405],
      [0.3, 0.35],
      [0.315, 0.31],
    ],
    color: INK.mane,
    edge: INK.maneArm,
    alpha: 0.55,
    lobes: 8,
    lobe: 0.045,
    ribs: 16,
    rib: 0.02,
    core: {
      rows: [
        [0.02, 0.4],
        [0.14, 0.38],
        [0.2, 0.33],
        [0.19, 0.29],
      ],
      color: INK.maneArm,
      alpha: 0.6,
    },
    tentacles: {
      count: 190,
      length: 0.95,
      radius: 0.0021,
      color: INK.maneArm,
      vary: 0.6,
    },
    arms: {
      count: 8,
      length: 0.55,
      width: 0.075,
      color: INK.maneArm,
      frill: 1.5,
      thick: 0.5,
    },
  })
}

export function silkyJelly(b: MeshBuilder): void {
  const bell: BellRow[] = [
    [0, 0.42],
    [0.11, 0.405],
    [0.19, 0.33],
    [0.225, 0.2],
    [0.225, 0.07],
    [0.2, 0.0],
  ]
  canals(b, bell, 8, 0.003, { color: INK.white, kind: KIND.jelly, alpha: 0.7 })
  b.tube(
    [
      [0, 0.34, 0],
      [0, 0.24, 0],
      [0, 0.16, 0],
    ],
    (u) => 0.026 * (1 - 0.5 * u),
    { color: INK.pale, kind: KIND.jelly, alpha: 0.7 },
    12,
    12,
  )
  jelly(b, {
    bell,
    color: INK.moon,
    alpha: 0.16,
    tentacles: {
      count: 32,
      length: 0.55,
      radius: 0.0055,
      color: INK.moon,
      tip: INK.white,
      vary: 0.35,
      glow: 0.8,
    },
  })
  // One arm that drops off, still glowing, to busy a hunter.
  b.tube(
    [
      [0.2, 0, 0.05],
      [0.21, -0.2, 0.07],
      [0.2, -0.42, 0.06],
    ],
    (u) => 0.007 * (1 - 0.6 * u),
    { color: INK.white, kind: KIND.jelly, alpha: 0.9, glow: 1, part: 1 },
    24,
    7,
  )
}

export function phantomJelly(b: MeshBuilder): void {
  jelly(b, {
    bell: [
      [0, 0.5],
      [0.05, 0.495],
      [0.1, 0.465],
      [0.128, 0.415],
      [0.132, 0.38],
    ],
    color: INK.phantom,
    alpha: 0.8,
    lobes: 14,
    lobe: 0.006,
    arms: {
      count: 4,
      length: 0.93,
      width: 0.052,
      color: INK.phantom,
      frill: 0.7,
      thick: 0.35,
    },
  })
  // A small fish that shelters with the jelly.
  b.body(
    [
      [0.2, 0.402, 0.398, 0.002],
      [0.19, 0.408, 0.391, 0.005],
      [0.165, 0.408, 0.392, 0.005],
      [0.13, 0.402, 0.398, 0.001],
    ],
    { color: INK.casper, wet: 0.8, sway: 0.3 },
    { nu: 18, nv: 12 },
  )
}

export function crownJelly(b: MeshBuilder): void {
  // The deep groove around the bell gives it the look of a crown.
  const bell: BellRow[] = [
    [0, 0.17],
    [0.12, 0.165],
    [0.22, 0.14],
    [0.262, 0.105],
    [0.248, 0.08],
    [0.3, 0.07],
    [0.36, 0.03],
    [0.375, -0.02],
  ]
  // A ring of light that runs round the rim when something grabs it.
  for (let i = 0; i < 40; i += 1) {
    const a = (i / 40) * TAU
    b.ball(
      [Math.cos(a) * 0.315, 0.058, Math.sin(a) * 0.315],
      [0.013, 0.009, 0.013],
      { color: INK.lens, wet: 1, glow: 1, order: i / 40, pulse: 0.6 },
      5,
      8,
    )
  }
  jelly(b, {
    bell,
    color: INK.atolla,
    edge: mix(INK.atolla, INK.moon, 0.35),
    alpha: 0.72,
    lobes: 20,
    lobe: 0.055,
    core: {
      rows: [
        [0.03, 0.11],
        [0.16, 0.09],
        [0.2, 0.04],
        [0.12, 0],
      ],
      color: INK.atolla,
      alpha: 0.95,
    },
    tentacles: {
      count: 20,
      length: 0.55,
      radius: 0.0062,
      color: INK.atolla,
      vary: 0.25,
      glow: 0.25,
    },
  })
  // One tentacle is several times longer than the rest.
  b.tube(
    Array.from({ length: 12 }, (_, k): Vec3 => {
      const t = k / 11
      return [0.35 + 0.1 * Math.sin(t * 4), -t * 1.25, 0.09 + 0.08 * Math.sin(t * 6)]
    }),
    (u) => 0.0075 * (1 - 0.6 * u),
    {
      color: INK.atolla,
      kind: KIND.jelly,
      alpha: 0.85,
      wet: 0.8,
      sway: (u) => 2 * u,
      phase: (u) => u * 6,
      pulse: (u) => 1 - u,
    },
    80,
    7,
  )
}

export function bigRedJelly(b: MeshBuilder): void {
  jelly(b, {
    bell: [
      [0, 0.44],
      [0.16, 0.425],
      [0.28, 0.36],
      [0.335, 0.25],
      [0.335, 0.16],
    ],
    color: INK.bigRed,
    alpha: 0.85,
    lobes: 32,
    lobe: 0.018,
    ribs: 32,
    rib: 0.008,
  })
  // Thick wrinkled arms instead of tentacles.
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU + 0.3
    const l = 0.55 + 0.14 * hash(i + 1)
    b.tube(
      [
        [Math.cos(a) * 0.08, 0.28, Math.sin(a) * 0.08],
        [Math.cos(a) * 0.15, 0.1, Math.sin(a) * 0.15],
        [Math.cos(a) * 0.17, 0.1 - l * 0.45, Math.sin(a) * 0.17],
        [Math.cos(a) * 0.13, 0.1 - l, Math.sin(a) * 0.13],
      ],
      (u) =>
        0.046 * (0.7 + 0.5 * Math.sin(u * 2.6)) * (1 - 0.55 * u) +
        0.005 * Math.sin(u * 90 + i),
      {
        color: (u, v) => mix(INK.bigRed, INK.black, 0.4 * noise2(u * 40, v * 9)),
        kind: KIND.wrinkled,
        wet: 0.8,
        thin: 0.4,
        sway: (u) => 0.9 * u,
        phase: (u) => u * 3 + i,
      },
      80,
      14,
    )
  }
}

export function psychedelicJelly(b: MeshBuilder): void {
  const bell: BellRow[] = [
    [0, 0.33],
    [0.12, 0.32],
    [0.22, 0.27],
    [0.29, 0.18],
    [0.31, 0.08],
  ]
  canals(b, bell, 8, 0.0055, { color: INK.white, kind: KIND.jelly, alpha: 0.95 }, 0.2)
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU
    b.ball(
      [Math.cos(a) * 0.15, 0.2, Math.sin(a) * 0.15],
      [0.028, 0.05, 0.028],
      { color: INK.angelOrange, kind: KIND.jelly, alpha: 0.9, wet: 0.9, pulse: 0.35 },
      12,
      12,
    )
  }
  b.tube(
    [
      [0, 0.27, 0],
      [0, 0.2, 0],
      [0, 0.12, 0],
    ],
    (u) => 0.05 - 0.02 * u,
    { color: INK.psychedelic, kind: KIND.jelly, alpha: 0.9 },
    12,
    14,
  )
  jelly(b, {
    bell,
    color: INK.psychedelic,
    edge: INK.bigRed,
    alpha: 0.38,
    tentacles: {
      count: 72,
      length: 0.6,
      radius: 0.004,
      color: INK.psychedelic,
      vary: 0.4,
    },
  })
}

export function combJelly(b: MeshBuilder): void {
  const wall = (u: number, a: number, k = 1): Vec3 => {
    const r = 0.27 * Math.sin(Math.PI * Math.min(u * 0.86 + 0.02, 1)) ** 0.7 * k
    const pinch = 0.72 + 0.28 * Math.abs(Math.cos(a))
    return [Math.cos(a) * r, 0.45 - 0.72 * u, Math.sin(a) * r * pinch]
  }
  // The blood-red stomach hides the glow of swallowed prey.
  b.ball([0, 0.1, 0], [0.11, 0.26, 0.085], { color: INK.comb, wet: 0.9 }, 30, 26)
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU + 0.39
    b.surface(
      110,
      3,
      (u, v) => {
        const p = wall(lerp(0.05, 0.9, u), a + (v - 0.5) * 0.12, 1.015)
        const tooth = 0.006 * Math.abs(Math.sin(u * 150))
        return [p[0] + Math.cos(a) * tooth, p[1], p[2] + Math.sin(a) * tooth]
      },
      {
        color: mix(INK.comb, INK.white, 0.2),
        kind: KIND.comb,
        wet: 0.9,
        order: (u) => u,
        thin: 0.5,
      },
    )
  }
  b.surface(
    60,
    64,
    (u, v) => wall(u, v * TAU),
    {
      color: INK.comb,
      kind: KIND.jelly,
      alpha: 0.62,
      wet: 0.95,
      pulse: (u) => 0.3 * u,
    },
    true,
  )
  // Two soft lobes close around food.
  for (const s of [-1, 1]) {
    b.surface(
      30,
      26,
      (u, v) => {
        const a = lerp(-1.15, 1.15, v)
        const r = 0.24 * (1 - 0.35 * u)
        return [s * Math.cos(a) * r, -0.12 - u * 0.33, Math.sin(a) * r * 0.85]
      },
      {
        color: INK.comb,
        kind: KIND.jelly,
        alpha: 0.55,
        wet: 0.95,
        flap: 0,
        sway: (u) => 0.5 * u,
        phase: s * 1.6,
      },
    )
  }
}

export function seaAngel(b: MeshBuilder): void {
  // Orange organs glow through a body like glass.
  b.ball(
    [0, 0.06, 0],
    [0.05, 0.14, 0.045],
    { color: INK.angelOrange, wet: 0.9 },
    24,
    20,
  )
  b.ball(
    [0, 0.36, 0],
    [0.036, 0.05, 0.034],
    { color: INK.angelOrange, wet: 0.9 },
    14,
    16,
  )
  for (const s of [-1, 1]) {
    b.tube(
      [
        [0.02, 0.44, s * 0.035],
        [0.025, 0.49, s * 0.045],
      ],
      (u) => 0.012 * (1 - 0.7 * u),
      { color: INK.angelOrange, wet: 0.9 },
      8,
      8,
    )
    b.surface(
      22,
      16,
      (u, v) => {
        const w = 0.34 * u
        const chord =
          0.12 * Math.sin(Math.PI * (0.22 + 0.7 * u)) ** 0.8 * (1 - u ** 7) ** 0.6
        return [
          0.02 * Math.sin(u * 3),
          0.2 + (0.5 - v) * chord * 1.4 + 0.02 * u,
          s * (0.06 + w),
        ]
      },
      {
        color: INK.angel,
        kind: KIND.jelly,
        alpha: 0.32,
        wet: 0.95,
        flap: (u) => u ** 1.2,
        phase: (_, v) => v * 0.9,
      },
    )
  }
  b.surface(
    64,
    36,
    (u, v) => {
      const a = v * TAU
      const r =
        u < 0.27
          ? 0.072 * Math.sin((u / 0.27) * Math.PI * 0.86 + 0.02) ** 0.6 + 0.002
          : lerp(0.036, 0.098, smooth(0.27, 0.42, u)) * (1 - ((u - 0.27) / 0.73) ** 2.2)
      return [Math.cos(a) * r, 0.47 - 0.97 * u, Math.sin(a) * r]
    },
    {
      color: INK.angel,
      kind: KIND.jelly,
      alpha: 0.24,
      wet: 1,
      sway: (u) => 0.3 * smooth(0.7, 1, u),
    },
    true,
  )
}

export function pyrosome(b: MeshBuilder): void {
  // A hollow tube of hundreds of small animals, each with its own light.
  const wall = (u: number, a: number, k = 1): Vec3 => {
    const r = (0.105 * smooth(-0.02, 0.1, u) + 0.02 * u) * k
    return [0.5 - u, Math.sin(a) * r, Math.cos(a) * r]
  }
  for (let ring = 0; ring < 34; ring += 1) {
    for (let i = 0; i < 18; i += 1) {
      const u = lerp(0.03, 0.97, (ring + 0.5 * (i % 2)) / 34)
      const a = ((i + hash(ring) * 0.8) / 18) * TAU
      const size = 0.0105 * (0.8 + 0.5 * hash(ring * 20 + i))
      b.ball(
        wall(u, a, 1.02),
        [size, size, size],
        {
          color: INK.pyrosome,
          kind: KIND.jelly,
          alpha: 0.6,
          wet: 1,
          glow: 0.8,
          order: u,
        },
        5,
        7,
      )
    }
  }
  b.surface(
    70,
    30,
    (u, v) => wall(u, v * TAU),
    { color: INK.pyrosome, kind: KIND.jelly, alpha: 0.35, wet: 1, pulse: 0.3 },
    true,
  )
}

export function larvacean(b: MeshBuilder): void {
  // The builder sits in the middle and beats its tail to pump water.
  b.ball(
    [0.02, 0.02, 0],
    [0.045, 0.03, 0.028],
    { color: INK.angelOrange, wet: 0.9 },
    14,
    16,
  )
  b.surface(
    40,
    6,
    (u, v) => [
      0.0 - u * 0.24,
      -0.02 - 0.09 * Math.sin(u * 2.6) + (v - 0.5) * 0.045 * (1 - 0.5 * u),
      0.004,
    ],
    {
      color: INK.angel,
      kind: KIND.jelly,
      alpha: 0.7,
      wet: 0.9,
      flap: (u) => u,
      phase: (u) => u * 5,
    },
  )
  // The inner filters: two ribbed wings.
  for (const s of [-1, 1]) {
    b.surface(
      40,
      24,
      (u, v) => {
        const a = lerp(0.3, 2.7, v)
        const r = 0.09 + 0.17 * u
        return [
          Math.cos(a) * r - 0.02,
          Math.sin(a) * r * 0.9 - 0.03,
          s * (0.03 + 0.15 * u ** 0.7 + 0.008 * Math.sin(v * 70)),
        ]
      },
      {
        color: INK.moon,
        kind: KIND.jelly,
        alpha: (_, v) => 0.16 + 0.22 * Math.abs(Math.sin(v * 70)),
        wet: 0.9,
        sway: (u) => 0.25 * u,
        phase: s,
      },
    )
  }
  // The outer house: a balloon of mucus that catches sinking food.
  b.surface(
    50,
    56,
    (u, v) => {
      const a = v * TAU
      const t = u * Math.PI
      const lump =
        1 +
        0.1 * noise2(u * 5, Math.cos(a) * 2 + 4) +
        0.05 * noise2(u * 14, Math.sin(a) * 6 + 9)
      return [
        Math.cos(t) * 0.5 * lump,
        Math.sin(t) * Math.sin(a) * 0.4 * lump,
        Math.sin(t) * Math.cos(a) * 0.36 * lump,
      ]
    },
    {
      color: INK.angel,
      kind: KIND.jelly,
      alpha: (u, v) => 0.05 + 0.12 * noise2(u * 16, Math.abs(v - 0.5) * 30),
      wet: 0.8,
      sway: 0.3,
      phase: (u) => u * 4,
    },
    true,
  )
}

/** Swimming bells in two rows, a stem, and many stinging side branches. */
function siphonophore(
  b: MeshBuilder,
  p: {
    bells: number
    bell: Vec3
    bellAlpha: number
    stem: Vec3
    length: number
    branches: number
    hang: number
    lure: Vec3
    lureGlow: number
  },
): void {
  const stem = (t: number): Vec3 => [
    0.06 * Math.sin(t * 4),
    0.5 - t * p.length,
    0.05 * Math.sin(t * 3 + 1),
  ]
  b.tube(
    Array.from({ length: 12 }, (_, k) => stem(k / 11)),
    (u) => 0.007 + 0.004 * smooth(0.3, 0.5, u),
    { color: p.stem, wet: 0.9, sway: (u) => u * 0.6, phase: (u) => u * 4 },
    90,
    8,
  )
  b.ball(
    [stem(0)[0], 0.52, stem(0)[2]],
    [0.012, 0.022, 0.012],
    { color: p.stem, wet: 1 },
    12,
    12,
  )
  for (let i = 0; i < p.branches; i += 1) {
    const t = lerp(0.38, 1, i / p.branches)
    const [x, y, z] = stem(t)
    const a = i * 2.4
    const l = p.hang * (0.6 + 0.5 * hash(i))
    const move = { sway: t * 0.6 + 0.5, phase: t * 4 + i * 0.4 }
    b.ball(
      [x + Math.cos(a) * 0.016, y, z + Math.sin(a) * 0.016],
      [0.013, 0.022, 0.013],
      { color: p.stem, wet: 0.9, ...move },
      8,
      8,
    )
    b.tube(
      [
        [x, y, z],
        [x + Math.cos(a) * l * 0.45, y - l * 0.35, z + Math.sin(a) * l * 0.45],
        [x + Math.cos(a) * l * 0.6, y - l, z + Math.sin(a) * l * 0.6],
      ],
      (u) => 0.0022 * (1 - 0.5 * u),
      {
        color: mix(p.stem, INK.pale, 0.4),
        kind: KIND.jelly,
        alpha: 0.85,
        wet: 0.9,
        sway: (u) => move.sway + u,
        phase: move.phase,
      },
      16,
      5,
    )
    b.ball(
      [x + Math.cos(a) * l * 0.6, y - l, z + Math.sin(a) * l * 0.6],
      [0.0065, 0.013, 0.0065],
      {
        color: p.lure,
        wet: 1,
        glow: p.lureGlow,
        order: t,
        sway: move.sway + 1,
        phase: move.phase,
      },
      7,
      8,
    )
  }
  for (let i = 0; i < p.bells; i += 1) {
    const t = 0.02 + (i / p.bells) * 0.33
    const [x, y, z] = stem(t)
    const s = i % 2 ? 1 : -1
    const size = 0.062 * smooth(-1, 3, i)
    b.at([x + s * size * 0.75, y, z], [0, 0, s * -1.15], size, () =>
      b.bell(
        [
          [0, 1],
          [0.5, 0.92],
          [0.78, 0.45],
          [0.8, -0.3],
          [0.6, -0.8],
          [0.4, -0.86],
        ],
        {
          color: p.bell,
          kind: KIND.jelly,
          alpha: p.bellAlpha,
          wet: 1,
          pulse: (u) => 0.04 * u,
        },
        { nu: 16, nv: 22 },
      ),
    )
  }
}

export function redSiphonophore(b: MeshBuilder): void {
  siphonophore(b, {
    bells: 18,
    bell: INK.moon,
    bellAlpha: 0.26,
    stem: INK.stem,
    length: 1,
    branches: 30,
    hang: 0.12,
    lure: INK.angelOrange,
    lureGlow: 0,
  })
}

export function anglerSiphonophore(b: MeshBuilder): void {
  // Red lights on the side branches twitch like small prey.
  siphonophore(b, {
    bells: 26,
    bell: INK.moon,
    bellAlpha: 0.2,
    stem: mix(INK.stem, INK.casper, 0.5),
    length: 1,
    branches: 40,
    hang: 0.08,
    lure: INK.atolla,
    lureGlow: 1,
  })
}

export function mysteryMollusc(b: MeshBuilder): void {
  // Bright stomach and gills inside a see-through body.
  b.ball(
    [-0.02, 0.02, 0],
    [0.09, 0.05, 0.045],
    { color: INK.mysteryFoot, wet: 0.95 },
    20,
    20,
  )
  b.tube(
    [
      [0.06, 0.02, 0],
      [-0.12, 0.03, 0],
      [-0.26, 0.01, 0],
    ],
    (u) => 0.013 * (1 - 0.4 * u),
    { color: INK.moonOrgan, wet: 0.95 },
    20,
    10,
  )
  // The hood closes over prey like a flytrap.
  b.surface(
    34,
    60,
    (u, v) => {
      const a = v * TAU
      const r = 0.06 + 0.24 * Math.sin(u * 1.75)
      return [
        0.1 + 0.36 * u - 0.05 * u * u,
        Math.sin(a) * r * 1.05 + 0.02,
        Math.cos(a) * r,
      ]
    },
    {
      color: INK.mystery,
      kind: KIND.jelly,
      alpha: 0.24,
      wet: 1,
      pulse: (u) => u,
      sway: (u) => 0.2 * u,
      phase: (_, v) => v * 9,
      glow: (u) => 0.5 * u,
      order: (u) => 0.5 - 0.5 * u,
    },
    true,
  )
  // Finger-like tail lobes, which can be dropped.
  for (let i = 0; i < 11; i += 1) {
    const s = i / 5 - 1
    b.tube(
      [
        [-0.24, 0.02 - 0.02 * Math.abs(s), s * 0.085],
        [-0.36, 0.05, s * 0.15],
        [-0.47 + 0.05 * Math.abs(s), 0.03 + 0.05 * Math.sin(i), s * 0.2],
      ],
      (u) => 0.017 * (1 - 0.7 * u),
      {
        color: mix(INK.mystery, INK.moonOrgan, 0.4),
        kind: KIND.jelly,
        alpha: 0.6,
        wet: 1,
        sway: (u) => 0.8 * u,
        phase: i,
        flap: (u) => 0.4 * u,
        glow: 0.9,
        order: (u) => 0.6 + 0.4 * u,
        part: i === 5 ? 1 : 0,
      },
      20,
      9,
    )
  }
  b.surface(
    44,
    28,
    (u, v) => {
      const a = v * TAU
      const r = 0.065 + 0.03 * Math.sin(u * Math.PI)
      return [0.13 - 0.42 * u, Math.sin(a) * r * 0.95 + 0.015, Math.cos(a) * r]
    },
    {
      color: INK.mystery,
      kind: KIND.jelly,
      alpha: 0.26,
      wet: 1,
      glow: 0.4,
      order: (u) => 0.4 + 0.4 * u,
    },
    true,
  )
}
