import { KIND, hash, lerp, mix, noise2, smooth, spline } from '../kit'
import type { MeshBuilder, Skin, Vec3 } from '../kit'
import { INK } from '../palette'

const TAU = Math.PI * 2
type Row = readonly [number, number, number, number]

/** Fans of stiff hairs along both sides, used by swimming and crawling worms. */
function bristles(
  b: MeshBuilder,
  segments: number,
  at: (t: number) => { p: Vec3; w: number },
  length: number,
  radius: number,
  skin: Skin,
  perSide = 4,
): void {
  for (let i = 0; i < segments; i += 1) {
    const t = (i + 0.5) / segments
    const { p, w } = at(t)
    for (const s of [-1, 1]) {
      for (let k = 0; k < perSide; k += 1) {
        const f = perSide > 1 ? k / (perSide - 1) - 0.5 : 0
        const l =
          length *
          (0.8 + 0.4 * hash(i * 9 + k)) *
          Math.sin(Math.PI * (0.12 + 0.8 * t)) ** 0.5
        const root: Vec3 = [p[0], p[1] + f * w * 0.8, p[2] + s * w * 0.92]
        const tip: Vec3 = [
          p[0] - l * 0.35 + f * l * 0.5,
          p[1] + f * l * 1.1,
          p[2] + s * (w + l),
        ]
        b.tube(
          [root, mix(root, tip, 0.5), tip],
          (u) => radius * (1 - 0.8 * u),
          {
            ...skin,
            flap: (u) => 0.5 + 0.5 * u,
            phase: t * 16 + (s > 0 ? 0 : 0.6),
          },
          4,
          4,
        )
      }
    }
  }
}

export function pigbuttWorm(b: MeshBuilder): void {
  // Two swollen middle segments and a tiny snout pointing up.
  b.surface(
    70,
    64,
    (u, v) => {
      const t = u * Math.PI
      const a = v * TAU
      const cleft =
        1 -
        0.28 *
          Math.exp(-((Math.sin(a) * 4.5) ** 2)) *
          Math.max(-Math.cos(a), 0) *
          Math.sin(t)
      const r = Math.sin(t) ** 0.9 * 0.42 * cleft
      return [-Math.cos(a) * r, Math.cos(t) * 0.36, Math.sin(a) * r]
    },
    {
      color: (u, v) =>
        mix(INK.pigbutt, INK.white, 0.35 * noise2(u * 14, Math.abs(v - 0.5) * 22)),
      kind: KIND.jelly,
      alpha: 0.72,
      wet: 1,
      thin: 0.7,
      pulse: 0.4,
    },
    true,
  )
  b.tube(
    [
      [0.1, 0.33, 0],
      [0.13, 0.4, 0],
      [0.12, 0.46, 0],
    ],
    (u) => 0.06 - 0.03 * u,
    { color: INK.pigbutt, wet: 0.9, thin: 0.6 },
    16,
    16,
  )
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * TAU
    b.tube(
      [
        [0.12 + Math.cos(a) * 0.025, 0.45, Math.sin(a) * 0.025],
        [0.12 + Math.cos(a) * 0.05, 0.49, Math.sin(a) * 0.05],
        [0.12 + Math.cos(a) * 0.07, 0.485, Math.sin(a) * 0.07],
      ],
      (u) => 0.0045 * (1 - 0.6 * u),
      { color: INK.pigbutt, wet: 0.9, sway: (u) => u, phase: i },
      8,
      5,
    )
  }
  for (let i = 0; i < 7; i += 1) {
    const x = -0.16 + i * 0.045
    b.tube(
      [
        [x, -0.35, 0.01],
        [x, -0.37, 0],
        [x, -0.39, 0.004],
      ],
      (u) => 0.01 * (1 - 0.6 * u),
      { color: INK.white, wet: 0.7 },
      5,
      6,
    )
  }
}

export function pompeiiWorm(b: MeshBuilder): void {
  // The paper tube it builds on the hot chimney.
  b.tube(
    [
      [-0.5, -0.06, 0],
      [-0.3, -0.04, 0.02],
      [-0.1, 0, 0.0],
      [0.06, 0.02, 0],
    ],
    (u) => 0.105 + 0.012 * Math.sin(u * 60) + 0.014 * noise2(u * 20, 3),
    {
      color: (u, v) => mix(INK.tube, INK.mud, 0.7 * noise2(u * 16, v * 6)),
      kind: KIND.wrinkled,
      wet: 0.15,
    },
    70,
    28,
  )
  const path: Vec3[] = [
    [-0.12, 0.01, 0],
    [0.08, 0.03, 0],
    [0.24, 0.07, 0.01],
    [0.36, 0.09, 0],
  ]
  b.tube(
    path,
    (u) => 0.062 + 0.006 * Math.sin(u * 120),
    {
      color: mix(INK.worm, INK.fleece, 0.35),
      kind: KIND.wrinkled,
      wet: 0.7,
      sway: (u) => 0.2 * u,
    },
    100,
    22,
  )
  // A grey fleece of living bacteria covers its back.
  for (let i = 0; i < 900; i += 1) {
    const t = 0.1 + 0.86 * hash(i * 1.7)
    const p = spline(path, t)
    const a = lerp(0.12, 0.88, hash(i * 3.3)) * Math.PI
    const dir: Vec3 = [-0.45, Math.sin(a), Math.cos(a)]
    const l = 0.05 + 0.035 * hash(i * 5.1)
    const root: Vec3 = [p[0], p[1] + Math.sin(a) * 0.058, p[2] + Math.cos(a) * 0.058]
    b.tube(
      [
        root,
        [
          root[0] + dir[0] * l * 0.4,
          root[1] + dir[1] * l * 0.6,
          root[2] + dir[2] * l * 0.6,
        ],
        [
          root[0] + dir[0] * l,
          root[1] + dir[1] * l * 0.85,
          root[2] + dir[2] * l * 0.85,
        ],
      ],
      (u) => 0.0028 * (1 - 0.6 * u),
      {
        color: mix(INK.fleece, INK.worm, 0.2 * hash(i)),
        wet: 0.3,
        thin: 0.5,
        sway: (u) => 0.5 * u,
        phase: t * 14,
      },
      3,
      3,
    )
  }
  // Red feathery gills around the head.
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * TAU
    const r = 0.05
    const l = 0.13 + 0.03 * hash(i)
    b.tube(
      [
        [0.35, 0.09 + Math.sin(a) * r * 0.7, Math.cos(a) * r * 0.7],
        [0.41, 0.09 + Math.sin(a) * (r + l * 0.45), Math.cos(a) * (r + l * 0.45)],
        [
          0.45 + 0.03 * hash(i + 4),
          0.09 + Math.sin(a) * (r + l * 0.8),
          Math.cos(a) * (r + l * 0.8),
        ],
      ],
      (u) => 0.0075 * (1 - 0.6 * u),
      {
        color: mix(INK.wormGill, INK.pale, 0.15 * hash(i)),
        wet: 0.9,
        thin: 0.6,
        sway: (u) => 0.9 * u,
        phase: a * 3,
      },
      16,
      7,
    )
  }
}

/** Tubeworms: hard white tubes with blood-red plumes that can pull back. */
function tubeworms(
  b: MeshBuilder,
  count: number,
  spread: number,
  plume: number,
  thin: number,
): void {
  for (let i = 0; i < count; i += 1) {
    const a = i * 2.4
    const r = spread * Math.sqrt(i / count)
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    const h = 0.55 + 0.42 * hash(i * 3 + 1) - 0.25 * (i / count)
    const lean = 0.18 * (hash(i * 7) - 0.5)
    const top: Vec3 = [x * 1.5 + lean, -0.5 + h, z * 1.5]
    const mid: Vec3 = [
      x * 1.15 + lean * 0.7 + 0.03 * Math.sin(i),
      -0.5 + h * 0.5,
      z * 1.2,
    ]
    b.tube(
      [[x * 0.8, -0.52, z * 0.8], mid, top],
      (u) => thin * (0.72 + 0.28 * u) * (1 + 0.05 * Math.sin(u * 40 + i)),
      {
        color: (u, v) =>
          mix(
            INK.tube,
            INK.mud,
            0.55 * smooth(0.55, 0, u) + 0.2 * noise2(u * 14, v * 5),
          ),
        kind: KIND.shell,
        wet: 0.35,
      },
      34,
      14,
    )
    const blades = 22
    for (let k = 0; k < blades; k += 1) {
      const c = (k / blades) * TAU
      const l = plume * (0.8 + 0.35 * hash(i * 40 + k))
      const o = thin * 0.55
      b.tube(
        [
          [
            top[0] + Math.cos(c) * o * 0.6,
            top[1] - 0.01,
            top[2] + Math.sin(c) * o * 0.6,
          ],
          [
            top[0] + Math.cos(c) * (o + l * 0.2),
            top[1] + l * 0.55,
            top[2] + Math.sin(c) * (o + l * 0.2),
          ],
          [
            top[0] + Math.cos(c) * (o + l * 0.36),
            top[1] + l,
            top[2] + Math.sin(c) * (o + l * 0.36),
          ],
        ],
        (u) => thin * 0.2 * (1 - 0.5 * u),
        {
          color: mix(INK.plume, INK.pale, 0.12 * hash(k)),
          wet: 0.85,
          thin: 0.5,
          sway: (u) => 0.4 + 0.8 * u,
          phase: i * 0.7 + x * 6,
          part: 1,
        },
        9,
        5,
      )
    }
  }
}

export const giantTubeworm = (b: MeshBuilder) => tubeworms(b, 22, 0.2, 0.15, 0.026)
export const hadalTubeworm = (b: MeshBuilder) => tubeworms(b, 46, 0.34, 0.06, 0.0095)

export function bomberWorm(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.46, 0.022, -0.02, 0.028],
    [0.42, 0.045, -0.045, 0.05],
    [0.3, 0.055, -0.056, 0.058],
    [0.05, 0.05, -0.052, 0.052],
    [-0.2, 0.04, -0.04, 0.042],
    [-0.4, 0.022, -0.022, 0.024],
    [-0.5, 0.004, -0.004, 0.004],
  ]
  b.body(
    rows,
    {
      color: (u, up) =>
        mix(
          mix(INK.bomber, INK.pale, 0.35 * smooth(-0.2, 0.8, up)),
          INK.gland,
          0.6 * smooth(0.2, 0.5, Math.sin(u * 5)) * smooth(0.3, -0.4, up),
        ),
      kind: KIND.smooth,
      wet: 0.95,
      thin: 0.5,
    },
    { nu: 150, nv: 26, relief: (u) => 0.05 * Math.sin(u * 190) },
  )
  bristles(
    b,
    30,
    (t) => {
      const r = spline(rows, 0.1 + 0.86 * t)
      return { p: [r[0], 0, 0], w: r[3] }
    },
    0.17,
    0.0021,
    { color: INK.gossamer, wet: 0.9, thin: 0.8 },
    6,
  )
  // Eight sacs of green light behind the head: the bombs.
  for (let i = 0; i < 8; i += 1) {
    const s = i % 2 ? 1 : -1
    const x = 0.37 - Math.floor(i / 2) * 0.035
    b.ball(
      [x, -0.02 - 0.012 * (i % 4), s * 0.066],
      [0.018, 0.0145, 0.0145],
      {
        color: INK.bomb,
        wet: 1,
        thin: 0.7,
        glow: 0.9,
        order: i / 8,
        part: i === 1 ? 1 : 0,
        sway: 0.4,
        phase: i,
      },
      10,
      12,
    )
  }
  for (const s of [-1, 1]) {
    b.tube(
      [
        [0.45, 0.01, s * 0.015],
        [0.52, 0.03, s * 0.05],
        [0.56, 0, s * 0.1],
        [0.55, -0.05, s * 0.13],
      ],
      (u) => 0.0085 * (1 - 0.6 * u),
      { color: INK.bomber, wet: 0.9, sway: (u) => u, phase: s * 2 },
      24,
      8,
    )
  }
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * TAU
    b.tube(
      [
        [0.43, Math.sin(a) * 0.03, Math.cos(a) * 0.035],
        [0.47, Math.sin(a) * 0.06, Math.cos(a) * 0.07],
        [0.5, Math.sin(a) * 0.075, Math.cos(a) * 0.085],
      ],
      (u) => 0.005 * (1 - 0.6 * u),
      { color: INK.wormGill, wet: 0.9, sway: (u) => u, phase: i },
      10,
      6,
    )
  }
}

export function gossamerWorm(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.42, 0.012, -0.012, 0.02],
    [0.39, 0.024, -0.022, 0.035],
    [0.2, 0.024, -0.024, 0.03],
    [-0.1, 0.02, -0.02, 0.024],
    [-0.35, 0.012, -0.012, 0.014],
    [-0.5, 0.003, -0.003, 0.003],
  ]
  b.body(
    rows,
    { color: INK.gossamer, kind: KIND.jelly, alpha: 0.6, wet: 1 },
    { nu: 130, nv: 20, relief: (u) => 0.06 * Math.sin(u * 200) },
  )
  b.tube(
    [
      [0.38, 0, 0],
      [0, 0, 0],
      [-0.46, 0, 0],
    ],
    (u) => 0.007 * (1 - 0.7 * u),
    { color: INK.worm, wet: 0.9 },
    50,
    7,
  )
  // Paddle feet with forked ends row in waves down the body.
  for (let i = 0; i < 26; i += 1) {
    const t = i / 26
    const x = lerp(0.35, -0.44, t)
    const l = 0.15 * Math.sin(Math.PI * (0.16 + 0.78 * t)) ** 0.8
    for (const s of [-1, 1]) {
      const move = {
        flap: (u: number) => u,
        sway: (u: number) => 0.6 * u,
        phase: t * 15 + (s > 0 ? 0 : 0.4),
      }
      const root: Vec3 = [x, -0.004, s * 0.022]
      const end: Vec3 = [x - 0.02, -0.012, s * (0.022 + l * 0.7)]
      b.tube(
        [root, mix(root, end, 0.5), end],
        (u) => 0.0115 * (1 - 0.35 * u),
        { color: INK.gossamer, kind: KIND.jelly, alpha: 0.6, wet: 1, ...move },
        10,
        8,
      )
      for (const f of [-1, 1]) {
        b.ball(
          [end[0] + f * 0.013, end[1], end[2] + s * l * 0.2],
          [0.012, 0.004, l * 0.2],
          {
            color: INK.angelOrange,
            kind: KIND.jelly,
            alpha: 0.65,
            wet: 1,
            flap: 1,
            sway: 0.6,
            phase: move.phase,
            glow: 0.9,
            order: t,
          },
          8,
          10,
        )
      }
    }
  }
  // Two whip-like feelers, almost as long as the animal.
  for (const s of [-1, 1]) {
    b.tube(
      [
        [0.4, 0, s * 0.02],
        [0.4, 0.01, s * 0.16],
        [0.2, 0.03, s * 0.3],
        [-0.08, 0.04, s * 0.34],
        [-0.32, 0.02, s * 0.33],
      ],
      (u) => 0.0038 * (1 - 0.6 * u),
      {
        color: INK.pale,
        wet: 0.9,
        thin: 0.7,
        sway: (u) => 1.2 * u,
        phase: (u) => u * 3 + s,
      },
      70,
      6,
    )
    b.ball(
      [0.405, 0.014, s * 0.013],
      [0.0055, 0.005, 0.0055],
      { color: INK.eyeDark, wet: 1 },
      6,
      8,
    )
  }
}

interface CucumberPlan {
  rows: readonly Row[]
  color: Vec3
  dark: Vec3
  alpha?: number
  feet: number
  foot: number
  footWidth: number
  ground: number
  papillae?: readonly { at: Vec3; tip: Vec3; radius: number }[]
}

/** Soft walkers of the deep mud. Water pressure moves their tube feet. */
function cucumber(b: MeshBuilder, p: CucumberPlan): void {
  const kind = p.alpha === undefined ? KIND.wrinkled : KIND.jelly
  const skin: Skin = { color: p.color, kind, alpha: p.alpha ?? 1, wet: 0.95, thin: 0.6 }
  for (let i = 0; i < p.feet; i += 1) {
    const t = (i + 0.5) / p.feet
    const r = spline(p.rows, 0.12 + 0.78 * t)
    for (const s of [-1, 1]) {
      const root: Vec3 = [r[0], r[2] + 0.02, s * r[3] * 0.6]
      const end: Vec3 = [r[0] + 0.012, p.ground, s * (r[3] * 0.6 + p.foot * 0.35)]
      b.tube(
        [root, mix(root, end, 0.55), end],
        (u) => p.footWidth * (1 - 0.35 * u + 0.25 * smooth(0.85, 1, u)),
        {
          ...skin,
          color: mix(p.color, INK.white, 0.15),
          sway: (u) => 0.6 * Math.sin(u * Math.PI),
          phase: t * 9 + s,
        },
        14,
        12,
      )
    }
  }
  for (const { at, tip, radius } of p.papillae ?? []) {
    b.tube(
      [at, mix(at, tip, 0.55), tip],
      (u) => radius * (1 - 0.55 * u),
      { ...skin, sway: (u) => 0.9 * u, phase: at[0] * 9 + at[2] * 7 },
      22,
      10,
    )
  }
  // Food fingers around the mouth press mud into it.
  const [x, , bottom, w] = p.rows[0]
  for (let i = 0; i < 12; i += 1) {
    const a = Math.PI * (i / 11)
    const z = Math.cos(a) * w * 1.1
    b.tube(
      [
        [x - 0.03, bottom + 0.03, z * 0.7],
        [x + 0.02, bottom, z],
        [x + 0.015, p.ground + 0.012, z * 1.2],
      ],
      (u) => 0.0095 + 0.007 * smooth(0.7, 1, u),
      { ...skin, color: mix(p.color, p.dark, 0.35), sway: (u) => 0.7 * u, phase: i },
      10,
      8,
    )
  }
  if (p.alpha !== undefined) {
    // Swallowed mud shows through the skin.
    b.tube(
      p.rows.slice(1, -1).map((r): Vec3 => [r[0], (r[1] + r[2]) / 2 - 0.01, 0]),
      (u) => 0.026 + 0.012 * Math.sin(u * 22),
      { color: INK.mud, wet: 0.6 },
      50,
      10,
    )
  }
  b.body(
    p.rows,
    {
      ...skin,
      color: (u, up) =>
        mix(p.color, p.dark, 0.55 * noise2(u * 22, up * 7) * smooth(1, -0.4, up)),
      pulse: 0.2,
    },
    { nu: 90, nv: 40, relief: (u, up) => 0.03 * noise2(u * 24, up * 6) },
  )
}

export function headlessChicken(b: MeshBuilder): void {
  const skin: Skin = { color: INK.chicken, kind: KIND.jelly, alpha: 0.5, wet: 1 }
  // A coiled gut full of mud shows through the clear red skin.
  b.tube(
    Array.from({ length: 14 }, (_, i): Vec3 => {
      const t = i / 13
      return [
        lerp(0.2, -0.3, t) + 0.03 * Math.sin(i * 2),
        0.02 + 0.07 * Math.cos(i * 1.5),
        0.08 * Math.sin(i * 1.5),
      ]
    }),
    (u) => 0.024 - 0.006 * u,
    { color: INK.mud, wet: 0.7 },
    100,
    9,
  )
  // The big front veil is the sail it swims with; the small one steers.
  const veil = (
    x: number,
    reach: number,
    height: number,
    from: number,
    to: number,
    n: number,
  ) => {
    b.surface(
      30,
      90,
      (u, v) => {
        const a = lerp(from, to, v)
        const finger = 1 - 0.16 * Math.sin(v * Math.PI * n) ** 2 * smooth(0.5, 1, u)
        const r = 0.13 + u * height * finger
        return [x + reach * u ** 1.3, Math.sin(a) * r, Math.cos(a) * r * 1.15]
      },
      {
        ...skin,
        color: mix(INK.chicken, INK.bigRed, 0.3),
        alpha: (u) => 0.62 - 0.25 * u,
        flap: (u) => u ** 1.2,
        phase: (u) => u * 1.4,
        sway: (u) => 0.4 * u,
        glow: (u) => 0.4 * u,
        order: (u) => 1 - u,
      },
    )
  }
  veil(0.2, 0.2, 0.33, 0.12 * Math.PI, 0.88 * Math.PI, 12)
  veil(-0.3, -0.13, 0.16, 1.1 * Math.PI, 1.9 * Math.PI, 14)
  for (let i = 0; i < 20; i += 1) {
    const a = (i / 20) * TAU
    b.tube(
      [
        [0.31, -0.02 + Math.sin(a) * 0.05, Math.cos(a) * 0.05],
        [0.37, -0.03 + Math.sin(a) * 0.09, Math.cos(a) * 0.09],
        [0.38, -0.05 + Math.sin(a) * 0.12, Math.cos(a) * 0.12],
      ],
      (u) => 0.009 + 0.005 * smooth(0.6, 1, u),
      { ...skin, alpha: 0.85, sway: (u) => u, phase: i },
      10,
      7,
    )
  }
  b.surface(
    70,
    52,
    (u, v) => {
      const a = v * TAU
      const r = 0.165 * Math.sin(Math.PI * (0.06 + 0.9 * u)) ** 0.55
      return [lerp(0.33, -0.42, u), Math.sin(a) * r, Math.cos(a) * r * 0.95]
    },
    {
      ...skin,
      alpha: (u, v) => 0.42 + 0.22 * noise2(u * 18, Math.abs(v - 0.5) * 26),
      pulse: 0.3,
      glow: (u, v) => 0.5 * smooth(0.55, 0.75, noise2(u * 40, Math.abs(v - 0.5) * 50)),
      order: (u) => u,
    },
    true,
  )
}

export function gummySquirrel(b: MeshBuilder): void {
  // The tail stands up like a sail.
  b.surface(
    40,
    14,
    (u, v) => {
      const s = v * 2 - 1
      const w = 0.075 * Math.sin(Math.PI * (0.18 + 0.72 * u)) ** 0.6
      return [-0.3 - 0.09 * Math.sin(u * 2.4) + 0.1 * u * u, 0.03 + 0.46 * u, s * w]
    },
    {
      color: INK.gummy,
      kind: KIND.jelly,
      alpha: 0.82,
      wet: 1,
      sway: (u) => 0.8 * u * u,
      phase: (u) => u * 2,
    },
  )
  b.tube(
    [
      [-0.29, 0, 0],
      [-0.385, 0.2, 0],
      [-0.36, 0.36, 0],
      [-0.29, 0.49, 0],
    ],
    (u) => 0.05 * (1 - 0.75 * u),
    {
      color: INK.gummy,
      kind: KIND.jelly,
      alpha: 0.8,
      wet: 1,
      sway: (u) => 0.8 * u * u,
      phase: (u) => u * 2,
    },
    34,
    14,
  )
  cucumber(b, {
    rows: [
      [0.46, 0.02, -0.035, 0.05],
      [0.42, 0.055, -0.055, 0.085],
      [0.25, 0.085, -0.065, 0.105],
      [0, 0.095, -0.065, 0.11],
      [-0.22, 0.08, -0.06, 0.095],
      [-0.36, 0.04, -0.035, 0.05],
    ],
    color: INK.gummy,
    dark: mix(INK.gummy, INK.gland, 0.6),
    alpha: 0.74,
    feet: 15,
    foot: 0.045,
    footWidth: 0.0125,
    ground: -0.115,
  })
}

export function seaPig(b: MeshBuilder): void {
  cucumber(b, {
    rows: [
      [0.4, 0.02, -0.03, 0.06],
      [0.36, 0.09, -0.055, 0.12],
      [0.2, 0.165, -0.07, 0.17],
      [0, 0.185, -0.07, 0.185],
      [-0.2, 0.16, -0.065, 0.165],
      [-0.36, 0.08, -0.04, 0.09],
      [-0.41, 0.02, -0.01, 0.02],
    ],
    color: INK.seaPig,
    dark: mix(INK.seaPig, INK.worm, 0.5),
    alpha: 0.86,
    feet: 6,
    foot: 0.14,
    footWidth: 0.031,
    ground: -0.235,
    // Two pairs of long feelers rise from its back.
    papillae: [
      { at: [0.2, 0.14, 0.07], tip: [0.36, 0.42, 0.16], radius: 0.022 },
      { at: [0.2, 0.14, -0.07], tip: [0.36, 0.42, -0.16], radius: 0.022 },
      { at: [-0.2, 0.14, 0.06], tip: [-0.38, 0.36, 0.13], radius: 0.02 },
      { at: [-0.2, 0.14, -0.06], tip: [-0.38, 0.36, -0.13], radius: 0.02 },
    ],
  })
}

export function crownedCucumber(b: MeshBuilder): void {
  cucumber(b, {
    rows: [
      [0.46, 0.01, -0.035, 0.05],
      [0.42, 0.045, -0.055, 0.08],
      [0.2, 0.08, -0.065, 0.1],
      [-0.05, 0.085, -0.065, 0.1],
      [-0.3, 0.06, -0.055, 0.075],
      [-0.46, 0.015, -0.02, 0.02],
    ],
    color: INK.cucumber,
    dark: mix(INK.cucumber, INK.chicken, 0.4),
    alpha: 0.84,
    feet: 11,
    foot: 0.07,
    footWidth: 0.018,
    ground: -0.15,
    papillae: Array.from({ length: 6 }, (_, i) => {
      const s = i % 2 ? 1 : -1
      const k = Math.floor(i / 2)
      return {
        at: [0.32 - k * 0.055, 0.055, s * 0.04] as Vec3,
        tip: [0.39 - k * 0.09, 0.27 - k * 0.03, s * (0.09 + k * 0.02)] as Vec3,
        radius: 0.0135,
      }
    }),
  })
}

export function deepestCucumber(b: MeshBuilder): void {
  cucumber(b, {
    rows: [
      [0.44, 0.02, -0.03, 0.05],
      [0.39, 0.075, -0.05, 0.095],
      [0.18, 0.115, -0.06, 0.13],
      [-0.08, 0.12, -0.06, 0.13],
      [-0.32, 0.085, -0.05, 0.095],
      [-0.44, 0.02, -0.02, 0.03],
    ],
    color: mix(INK.seaPig, INK.cucumber, 0.45),
    dark: INK.cucumber,
    alpha: 0.7,
    feet: 8,
    foot: 0.09,
    footWidth: 0.024,
    ground: -0.17,
    papillae: [
      { at: [0.25, 0.09, 0.05], tip: [0.36, 0.23, 0.1], radius: 0.016 },
      { at: [0.25, 0.09, -0.05], tip: [0.36, 0.23, -0.1], radius: 0.016 },
      { at: [0.05, 0.11, 0.05], tip: [0.05, 0.22, 0.1], radius: 0.014 },
      { at: [0.05, 0.11, -0.05], tip: [0.05, 0.22, -0.1], radius: 0.014 },
    ],
  })
}
