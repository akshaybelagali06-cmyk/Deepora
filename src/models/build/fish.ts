import { KIND, hash, lerp, mix, noise2, smooth, spline } from '../kit'
import type { MeshBuilder, Skin, Vec3 } from '../kit'
import { INK } from '../palette'

const TAU = Math.PI * 2
type Row = readonly [number, number, number, number]

/** A fin along the back or belly, from `from` to `to` on the x axis. */
interface Ridge {
  from: number
  to: number
  height: number
  /** Where the fin is highest, 0 front to 1 back. */
  peak?: number
  sweep?: number
  below?: boolean
  color?: Vec3
  spiky?: number
  sway?: number
  rays?: number
}

interface Paired {
  /** Root front, root back, tip front, tip back on the right side. */
  at: readonly [Vec3, Vec3, Vec3, Vec3]
  color?: Vec3
  notch?: number
  rays?: number
  thin?: number
}

interface FishPlan {
  rows: readonly Row[]
  back: Vec3
  belly: Vec3
  /** Where back meets belly, -1 to 1. */
  line?: number
  pattern?: (u: number, up: number, base: Vec3) => Vec3
  kind?: number
  wet?: number
  finColor: Vec3
  ridges?: readonly Ridge[]
  paired?: readonly Paired[]
  tail?: {
    length: number
    span: number
    fork?: number
    /** Makes the upper lobe longer, as in sharks. */
    upper?: number
    color?: Vec3
  }
  flukes?: { length: number; span: number }
  /** Place, radius, iris, pupil. */
  eye?: { at: Vec3; radius: number; iris: Vec3; pupil?: number; gaze?: Vec3 }
  /** Position of the gill opening along the body. */
  gill?: number
  /** Mouth line: how far back it runs and its height at the snout. */
  mouth?: { back: number; y: number; drop?: number }
  relief?: (u: number, up: number, side: number) => number
  detail?: readonly [number, number]
  power?: number
}

/** Height and width of a body at a place on the x axis. */
export function sectionAt(rows: readonly Row[], x: number): readonly number[] {
  let low = 0
  let high = 1
  for (let i = 0; i < 18; i += 1) {
    const middle = (low + high) / 2
    if (spline(rows, middle)[0] > x) low = middle
    else high = middle
  }
  return spline(rows, low)
}

const rays = (color: Vec3, count: number) => (u: number, v: number) => {
  const ray = Math.abs(Math.sin(u * count * Math.PI)) ** 6
  return mix(color, mix(color, INK.black, 0.55), ray * (1 - 0.4 * v))
}

export function finSkin(color: Vec3, count = 14, thin = 0.7): Skin {
  return {
    color: rays(color, count),
    kind: KIND.smooth,
    wet: 0.55,
    thin: (_, v) => thin * (0.4 + 0.6 * v),
    sway: (_, v) => 0.35 * v * v,
    phase: (u) => u * 3,
  }
}

function ridge(b: MeshBuilder, plan: FishPlan, r: Ridge): void {
  const side = r.below ? -1 : 1
  const peak = r.peak ?? 0.3
  const skin = finSkin(r.color ?? plan.finColor, r.rays ?? 18)
  b.surface(
    r.spiky ? 60 : 32,
    8,
    (u, v) => {
      const x = lerp(r.from, r.to, u)
      const [, top, bottom, w] = sectionAt(plan.rows, x)
      const y = r.below ? bottom : top
      const rise =
        u < peak ? smooth(-0.1, 1, u / peak) : (1 - (u - peak) / (1 - peak)) ** 0.7
      const spike = r.spiky
        ? 0.75 + 0.25 * Math.abs(Math.sin(u * r.spiky * Math.PI))
        : 1
      const h = r.height * rise * spike * v
      // A thick root, so the fin grows out of the back instead of standing on it.
      return [x - (r.sweep ?? 0.5) * h, y + side * (h - 0.12 * w - 0.004), 0]
    },
    { ...skin, sway: (_, v) => (r.sway ?? 0.35) * v * v },
  )
}

export function eyes(
  b: MeshBuilder,
  at: Vec3,
  radius: number,
  iris: Vec3,
  lid: Vec3,
  { pupil = 0.5, gaze = [0.12, 0.08, 1] as Vec3 } = {},
): void {
  for (const s of [-1, 1]) {
    const place: Vec3 = [at[0], at[1], at[2] * s]
    b.at(
      place,
      [-s * Math.atan2(gaze[1], gaze[2]), s * Math.atan2(gaze[0], gaze[2]), 0],
      1,
      () =>
        b.tube(
          Array.from({ length: 13 }, (_, i): Vec3 => {
            const a = (i / 12) * TAU
            return [Math.cos(a) * radius, Math.sin(a) * radius, s * radius * 0.25]
          }),
          () => radius * 0.17,
          { color: lid, kind: KIND.smooth, wet: 0.7 },
          24,
          7,
        ),
    )
    b.eye(place, radius, [gaze[0], gaze[1], gaze[2] * s], iris, { pupil })
  }
}

/** Small light organs in a row, mirrored on both sides. */
export function lights(
  b: MeshBuilder,
  count: number,
  at: (t: number) => Vec3,
  radius: number,
): void {
  for (let i = 0; i < count; i += 1) {
    const t = count > 1 ? i / (count - 1) : 0
    const [x, y, z] = at(t)
    for (const s of [-1, 1]) {
      b.ball(
        [x, y, z * s],
        [radius, radius, radius * 0.7],
        { color: INK.lens, wet: 1, glow: 1, order: t },
        5,
        8,
      )
    }
  }
}

/** Curved, glassy teeth along a jaw. */
export function teeth(
  b: MeshBuilder,
  count: number,
  at: (t: number) => { root: Vec3; tip: Vec3 },
  radius: number,
  part = 0,
): void {
  for (let i = 0; i < count; i += 1) {
    const { root, tip } = at(count > 1 ? i / (count - 1) : 0)
    for (const s of [-1, 1]) {
      const a: Vec3 = [root[0], root[1], root[2] * s]
      const c: Vec3 = [tip[0], tip[1], tip[2] * s]
      const m: Vec3 = mix(a, c, 0.5)
      b.tube(
        [a, [m[0] + 0.12 * (c[1] - a[1]), m[1], m[2]], c],
        (u) => radius * (1 - u) + 0.0004,
        { color: INK.tooth, wet: 1, thin: 0.6, part },
        6,
        6,
      )
    }
  }
}

/** A lower jaw that can swing open as part 1. */
export function jaw(
  b: MeshBuilder,
  rows: readonly Row[],
  skin: Skin,
  inside: Vec3,
): void {
  b.surface(
    26,
    18,
    (u, v) => {
      const [x, top, bottom, w] = spline(rows, u)
      const a = v * Math.PI
      return [x, top - Math.sin(a) * (top - bottom), Math.cos(a) * w]
    },
    { ...skin, part: 1 },
  )
  b.surface(
    26,
    10,
    (u, v) => {
      const [x, top, bottom, w] = spline(rows, u)
      const a = v * Math.PI
      return [x, top - Math.sin(a) * (top - bottom) * 0.55, Math.cos(a) * w * 0.93]
    },
    { color: inside, wet: 0.8, part: 1 },
  )
}

export function fish(b: MeshBuilder, plan: FishPlan): void {
  const { rows, back, belly } = plan
  const line = plan.line ?? 0
  const [nu, nv] = plan.detail ?? [110, 44]
  const mouth = plan.mouth
  const x0 = rows[0][0]
  const x1 = rows[rows.length - 1][0]
  b.body(
    rows,
    {
      color: (u, up) => {
        const base = mix(belly, back, smooth(line - 0.45, line + 0.45, up))
        const x = lerp(x0, x1, u)
        let c = plan.pattern?.(u, up, base) ?? base
        if (mouth && x > mouth.back) {
          const y = mouth.y - (mouth.drop ?? 0.2) * (x0 - x)
          const [, top, bottom] = sectionAt(rows, x)
          const at = (y - (top + bottom) / 2) / ((top - bottom) / 2 + 1e-4)
          c = mix(c, INK.mouth, 0.85 * smooth(0.12, 0.03, Math.abs(up - at)))
        }
        return c
      },
      kind: plan.kind ?? KIND.scales,
      wet: plan.wet ?? 0.5,
    },
    {
      nu,
      nv,
      power: plan.power,
      relief: (u, up, side) => {
        const x = lerp(x0, x1, u)
        // The gill cover ends in a soft step behind the head.
        const gill = plan.gill
          ? 0.05 *
            smooth(plan.gill - 0.004, plan.gill + 0.012, x + 0.03 * up * up) *
            smooth(plan.gill + 0.13, plan.gill + 0.02, x) *
            Math.abs(side)
          : 0
        return gill + (plan.relief?.(u, up, side) ?? 0)
      },
    },
  )

  // Closes the snout with a small dome.
  const [, top0, bottom0, w0] = rows[0]
  b.surface(
    6,
    nv,
    (u, v) => {
      const a = v * TAU
      const r = Math.cos((u * Math.PI) / 2)
      const round = (n: number) => Math.sign(n) * Math.abs(n) ** (plan.power ?? 1)
      return [
        x0 + Math.sin((u * Math.PI) / 2) * Math.min((top0 - bottom0) * 0.35, 0.012),
        (top0 + bottom0) / 2 + (round(Math.sin(a)) * (top0 - bottom0) * r) / 2,
        round(Math.cos(a)) * w0 * r,
      ]
    },
    {
      color: (_, v) =>
        mix(belly, back, smooth(line - 0.45, line + 0.45, Math.sin(v * TAU))),
      kind: plan.kind ?? KIND.scales,
      wet: plan.wet ?? 0.5,
    },
    true,
  )

  plan.ridges?.forEach((r) => ridge(b, plan, r))
  for (const { at, color, notch, rays: count, thin } of plan.paired ?? []) {
    for (const s of [-1, 1]) {
      const [a, c, d, e] = at.map((p): Vec3 => [p[0], p[1], p[2] * s])
      b.fin(
        a,
        c,
        d,
        e,
        {
          ...finSkin(color ?? plan.finColor, count ?? 12, thin),
          flap: (_, v) => v ** 1.3,
          phase: (u) => u * 1.4 + (s > 0 ? 0 : 0.5),
        },
        { nu: 20, nv: 12, notch: notch ?? -0.18, bulge: 0 },
      )
    }
  }
  if (plan.tail) {
    const { length, span, fork = 0.4, upper = 0, color } = plan.tail
    const [, top, bottom] = rows[rows.length - 1]
    const root = Math.max((top - bottom) / 2, 0.004)
    const middle = (top + bottom) / 2
    b.surface(
      40,
      14,
      (u, v) => {
        const s = u * 2 - 1
        const lobe = 1 + upper * s
        const reach = length * lobe * (1 - fork * (1 - Math.abs(s) ** 1.4))
        return [
          x1 + 0.012 - v * reach,
          middle + s * lerp(root, span * lobe, v ** 0.85) + upper * 0.35 * length * v,
          0,
        ]
      },
      { ...finSkin(color ?? plan.finColor, 24), sway: 0 },
    )
  }
  if (plan.flukes) {
    const { length, span } = plan.flukes
    const y = (rows[rows.length - 1][1] + rows[rows.length - 1][2]) / 2
    for (const s of [-1, 1]) {
      for (const side of [-1, 1]) {
        b.surface(
          26,
          12,
          (u, v) => {
            const lead = x1 + 0.03 - length * 0.95 * u ** 1.5
            const chord =
              length * 0.85 * (1 - u) ** 0.55 * (0.8 + 0.5 * smooth(0, 0.25, u))
            return [
              lead - v * chord,
              y + side * 0.011 * (1 - u) * Math.sin(v * Math.PI) ** 0.7,
              s * u * span,
            ]
          },
          { color: back, kind: plan.kind, wet: 0.5 },
        )
      }
    }
  }
  if (plan.eye) {
    const { at, radius, iris, pupil, gaze } = plan.eye
    eyes(b, at, radius, iris, mix(back, INK.black, 0.3), { pupil, gaze })
  }
}

const mottle =
  (size: number, amount: number, dark: Vec3) => (u: number, up: number, base: Vec3) =>
    mix(
      base,
      dark,
      amount * smooth(0.45, 0.75, noise2(u * size + 7, up * size * 0.35 + 9)),
    )

export function flyingFish(b: MeshBuilder): void {
  fish(b, {
    rows: [
      [0.42, 0.004, -0.012, 0.004],
      [0.39, 0.035, -0.042, 0.03],
      [0.32, 0.062, -0.07, 0.052],
      [0.2, 0.075, -0.082, 0.062],
      [0.02, 0.07, -0.076, 0.056],
      [-0.14, 0.05, -0.052, 0.036],
      [-0.26, 0.028, -0.026, 0.016],
      [-0.32, 0.024, -0.022, 0.01],
    ],
    back: INK.flyBack,
    belly: INK.white,
    line: 0.05,
    finColor: INK.flyWing,
    wet: 0.8,
    gill: 0.24,
    mouth: { back: 0.375, y: -0.006 },
    ridges: [
      { from: -0.1, to: -0.24, height: 0.06, peak: 0.25, sweep: 0.8 },
      { from: -0.12, to: -0.24, height: 0.045, peak: 0.25, sweep: 0.8, below: true },
    ],
    tail: { length: 0.17, span: 0.13, fork: 0.68, upper: -0.35 },
    paired: [
      // The wings: very long side fins.
      {
        at: [
          [0.225, 0.02, 0.055],
          [0.185, 0.005, 0.055],
          [-0.02, 0.06, 0.5],
          [-0.24, 0.045, 0.3],
        ],
        rays: 16,
        notch: 0.06,
        thin: 0.9,
      },
      {
        at: [
          [0.08, -0.07, 0.03],
          [0.05, -0.072, 0.03],
          [0, -0.12, 0.09],
          [-0.04, -0.11, 0.06],
        ],
      },
    ],
    eye: { at: [0.345, 0.012, 0.042], radius: 0.024, iris: INK.eyeSilver, pupil: 0.55 },
  })
}

export function oceanSunfish(b: MeshBuilder): void {
  fish(b, {
    rows: [
      [0.5, 0.012, -0.012, 0.012],
      [0.48, 0.05, -0.05, 0.036],
      [0.4, 0.135, -0.14, 0.076],
      [0.25, 0.225, -0.24, 0.1],
      [0.05, 0.27, -0.28, 0.1],
      [-0.12, 0.265, -0.27, 0.075],
      [-0.25, 0.24, -0.245, 0.036],
      [-0.33, 0.225, -0.23, 0.012],
    ],
    back: INK.molaBack,
    belly: INK.molaBelly,
    kind: KIND.wrinkled,
    wet: 0.4,
    finColor: INK.molaBack,
    pattern: (u, up, base) =>
      mix(base, INK.white, 0.5 * smooth(0.6, 0.85, noise2(u * 24, up * 9 + 4))),
    ridges: [
      { from: -0.1, to: -0.31, height: 0.38, peak: 0.55, sweep: 0.28, sway: 1.4 },
      {
        from: -0.1,
        to: -0.31,
        height: 0.36,
        peak: 0.55,
        sweep: 0.28,
        below: true,
        sway: 1.4,
      },
    ],
    paired: [
      {
        at: [
          [0.12, 0.02, 0.09],
          [0.08, -0.05, 0.09],
          [0.03, 0.07, 0.17],
          [-0.02, 0.0, 0.16],
        ],
      },
    ],
    eye: { at: [0.37, 0.045, 0.062], radius: 0.022, iris: INK.eyeSilver, pupil: 0.6 },
  })
  // Parted lips around a beak that never closes.
  b.ball([0.498, 0, 0], [0.012, 0.02, 0.017], { color: INK.molaBelly, wet: 0.5 })
  b.ball([0.507, 0, 0], [0.006, 0.01, 0.011], { color: INK.black, wet: 0.9 })
  // The clavus: a frilled rudder instead of a tail.
  b.surface(
    50,
    10,
    (u, v) => {
      const s = u * 2 - 1
      return [
        -0.32 - v * (0.085 * (1 - s * s * 0.5) + 0.012 * Math.cos(s * 22)),
        s * 0.226 * (1 - 0.05 * v),
        0,
      ]
    },
    { ...finSkin(INK.molaBelly, 12, 0.4), sway: (_, v) => v * 0.5 },
  )
}

export function coelacanth(b: MeshBuilder): void {
  fish(b, {
    rows: [
      [0.5, 0.01, -0.02, 0.012],
      [0.47, 0.055, -0.06, 0.05],
      [0.38, 0.1, -0.095, 0.085],
      [0.24, 0.128, -0.12, 0.1],
      [0.08, 0.13, -0.128, 0.092],
      [-0.1, 0.112, -0.112, 0.07],
      [-0.26, 0.086, -0.086, 0.04],
      [-0.42, 0.045, -0.045, 0.014],
    ],
    back: INK.coelacanth,
    belly: mix(INK.coelacanth, INK.coelacanthSpot, 0.2),
    wet: 0.4,
    pattern: (u, up, base) =>
      mix(
        mix(base, INK.black, 0.35 * noise2(u * 40, up * 12)),
        INK.coelacanthSpot,
        0.85 * smooth(0.62, 0.8, noise2(u * 26 + 3, up * 5 + 20)),
      ),
    detail: [220, 90],
    finColor: INK.coelacanth,
    gill: 0.24,
    mouth: { back: 0.36, y: -0.03, drop: 0.12 },
    ridges: [
      { from: 0.13, to: 0.0, height: 0.13, peak: 0.25, sweep: 0.5, spiky: 8 },
      // The rounded tail in three parts.
      { from: -0.2, to: -0.45, height: 0.1, peak: 0.55, sweep: 0.35 },
      { from: -0.2, to: -0.45, height: 0.1, peak: 0.55, sweep: 0.35, below: true },
    ],
    tail: { length: 0.09, span: 0.05, fork: -0.25 },
    eye: { at: [0.37, 0.035, 0.074], radius: 0.021, iris: INK.eyeGreen, pupil: 0.62 },
  })
  // Fleshy lobes move like slow legs; the fin sits at the end of each one.
  const lobe = (root: Vec3, tip: Vec3, size: number, phase: number) => {
    const out: Vec3 = [tip[0] - root[0], tip[1] - root[1], tip[2] - root[2]]
    const flap = (v: number) => v * 0.8
    b.tube(
      [root, mix(root, tip, 0.5), tip],
      (u) => size * (0.5 - 0.28 * u),
      { color: INK.coelacanth, kind: KIND.scales, flap: (u) => flap(u * 0.5), phase },
      12,
      12,
      0.45,
    )
    b.surface(
      18,
      8,
      (u, v) => {
        const a = (u - 0.5) * 2.6
        const r = size * (0.16 + 0.85 * v)
        const l = Math.hypot(...out)
        const d: Vec3 = [out[0] / l, out[1] / l, out[2] / l]
        return [
          tip[0] + d[0] * Math.cos(a) * r + Math.sin(a) * r * 0.75,
          tip[1] + d[1] * Math.cos(a) * r,
          tip[2] + d[2] * Math.cos(a) * r,
        ]
      },
      {
        ...finSkin(INK.coelacanth, 14),
        flap: (_, v) => flap(0.5 + 0.5 * v),
        phase,
      },
    )
  }
  for (const s of [-1, 1]) {
    lobe([0.22, -0.05, s * 0.09], [0.13, -0.12, s * 0.19], 0.11, s)
    lobe([0.02, -0.11, s * 0.04], [-0.05, -0.18, s * 0.09], 0.09, s + 3)
  }
  lobe([-0.08, 0.1, 0], [-0.14, 0.18, 0], 0.1, 1.5)
  lobe([-0.16, -0.09, 0], [-0.22, -0.17, 0], 0.09, 4.5)
}

export function oarfish(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.5, 0.004, -0.006, 0.003],
    [0.49, 0.017, -0.018, 0.0075],
    [0.465, 0.026, -0.024, 0.01],
    [0.36, 0.027, -0.025, 0.009],
    [0.1, 0.026, -0.024, 0.008],
    [-0.2, 0.02, -0.018, 0.006],
    [-0.42, 0.01, -0.008, 0.003],
    [-0.5, 0.002, -0.001, 0.001],
  ]
  fish(b, {
    rows,
    back: INK.silver,
    belly: INK.silver,
    wet: 0.85,
    kind: KIND.smooth,
    finColor: INK.oarfishFin,
    detail: [220, 24],
    pattern: (u, up, base) =>
      mix(
        base,
        INK.hatchetDark,
        0.75 * smooth(0.68, 0.75, noise2(u * 90, up * 4 + 3)) +
          0.2 * smooth(0.2, 0, Math.abs(Math.sin(up * 12))),
      ),
    ridges: [
      {
        from: 0.45,
        to: -0.49,
        height: 0.022,
        peak: 0.03,
        sweep: 0.8,
        spiky: 70,
        rays: 90,
        sway: 0.5,
      },
    ],
    mouth: { back: 0.485, y: -0.002, drop: 0.6 },
    eye: {
      at: [0.476, 0.006, 0.0085],
      radius: 0.0065,
      iris: INK.eyeSilver,
      pupil: 0.55,
    },
  })
  // The crown of long red rays, and two oar-like belly fins.
  for (let i = 0; i < 9; i += 1) {
    const x = 0.477 - i * 0.004
    const h = 0.1 - i * 0.006
    b.tube(
      [
        [x, 0.02, 0],
        [x - 0.012, 0.02 + h * 0.5, 0.002],
        [x - 0.045, 0.02 + h, 0.004],
      ],
      (u) => 0.0011 + 0.0016 * smooth(0.8, 1, u),
      { color: INK.oarfishFin, wet: 0.6, thin: 0.6, sway: (u) => u, phase: i * 0.2 },
      18,
      5,
    )
  }
  for (const s of [-1, 1]) {
    b.tube(
      [
        [0.45, -0.02, s * 0.006],
        [0.42, -0.08, s * 0.03],
        [0.36, -0.14, s * 0.05],
        [0.29, -0.17, s * 0.06],
      ],
      (u) => 0.0012 + 0.004 * smooth(0.85, 0.94, u),
      { color: INK.oarfishFin, wet: 0.6, thin: 0.6, sway: (u) => u * 1.2, phase: s },
      36,
      6,
    )
  }
}

export function hatchetfish(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.4, 0.05, -0.03, 0.01],
    [0.37, 0.12, -0.12, 0.052],
    [0.27, 0.17, -0.25, 0.08],
    [0.13, 0.19, -0.31, 0.082],
    [0, 0.17, -0.3, 0.066],
    [-0.09, 0.12, -0.18, 0.044],
    [-0.18, 0.08, -0.05, 0.028],
    [-0.32, 0.05, -0.03, 0.014],
  ]
  fish(b, {
    rows,
    back: INK.hatchetDark,
    belly: INK.silver,
    line: 0.45,
    kind: KIND.smooth,
    wet: 0.92,
    finColor: INK.pale,
    gill: 0.17,
    pattern: (u, up, base) => mix(base, INK.hatchetDark, 0.3 * noise2(u * 12, up * 8)),
    mouth: { back: 0.33, y: 0.03, drop: 1.6 },
    ridges: [
      { from: 0.05, to: -0.08, height: 0.11, peak: 0.2, sweep: 0.7, rays: 9 },
      {
        from: -0.1,
        to: -0.28,
        height: 0.07,
        peak: 0.2,
        sweep: 0.7,
        below: true,
        rays: 10,
      },
    ],
    tail: { length: 0.17, span: 0.13, fork: 0.6 },
    paired: [
      {
        at: [
          [0.13, -0.15, 0.075],
          [0.11, -0.19, 0.072],
          [-0.02, -0.12, 0.16],
          [-0.05, -0.18, 0.13],
        ],
      },
    ],
  })
  // Tube-shaped eyes stare straight up, looking for shadows.
  for (const s of [-1, 1]) {
    const at: Vec3 = [0.3, 0.06, s * 0.034]
    b.tube(
      [
        at,
        [at[0] + 0.005, at[1] + 0.045, at[2] * 1.06],
        [at[0] + 0.01, at[1] + 0.085, at[2] * 1.1],
      ],
      (u) => 0.043 - 0.003 * u,
      { color: mix(INK.silver, INK.hatchetDark, 0.6), wet: 0.95 },
      10,
      18,
    )
    b.eye(
      [at[0] + 0.01, at[1] + 0.078, at[2] * 1.1],
      0.043,
      [0.12, 1, s * 0.12],
      INK.eyeSilver,
      {
        pupil: 0.72,
      },
    )
  }
  // Lights on the belly hide its shadow from below.
  lights(
    b,
    12,
    (t) => [lerp(0.25, -0.03, t), lerp(-0.235, -0.27, Math.sin(t * Math.PI)), 0.035],
    0.013,
  )
  lights(b, 6, (t) => [lerp(-0.1, -0.26, t), lerp(-0.08, -0.025, t), 0.02], 0.009)
}

export function lanternfish(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.44, 0.03, -0.02, 0.012],
    [0.41, 0.075, -0.07, 0.05],
    [0.32, 0.1, -0.1, 0.07],
    [0.16, 0.105, -0.105, 0.066],
    [-0.02, 0.085, -0.085, 0.048],
    [-0.18, 0.055, -0.052, 0.028],
    [-0.31, 0.036, -0.034, 0.014],
  ]
  fish(b, {
    rows,
    back: INK.lanternBack,
    belly: INK.lanternSide,
    line: 0.1,
    wet: 0.8,
    finColor: INK.pale,
    gill: 0.2,
    mouth: { back: 0.27, y: -0.01, drop: 0.32 },
    ridges: [
      { from: 0.08, to: -0.08, height: 0.1, peak: 0.25, sweep: 0.7, rays: 12 },
      { from: -0.06, to: -0.22, height: 0.075, peak: 0.2, sweep: 0.7, below: true },
    ],
    tail: { length: 0.17, span: 0.14, fork: 0.62 },
    paired: [
      {
        at: [
          [0.19, -0.03, 0.062],
          [0.17, -0.055, 0.06],
          [0.02, -0.06, 0.14],
          [0.01, -0.09, 0.11],
        ],
      },
    ],
    eye: { at: [0.355, 0.03, 0.047], radius: 0.042, iris: INK.eyeSilver, pupil: 0.62 },
  })
  lights(
    b,
    11,
    (t) => [lerp(0.27, -0.24, t), lerp(-0.082, -0.03, t), lerp(0.045, 0.02, t)],
    0.0085,
  )
  lights(
    b,
    5,
    (t) => [lerp(0.18, -0.08, t), lerp(-0.035, -0.02, t), lerp(0.066, 0.05, t)],
    0.0075,
  )
}

export function megamouth(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.47, 0.03, -0.012, 0.035],
    [0.45, 0.07, -0.025, 0.085],
    [0.36, 0.105, -0.055, 0.118],
    [0.22, 0.115, -0.1, 0.115],
    [0.04, 0.105, -0.095, 0.092],
    [-0.14, 0.075, -0.07, 0.062],
    [-0.28, 0.042, -0.038, 0.032],
    [-0.36, 0.028, -0.022, 0.016],
  ]
  fish(b, {
    rows,
    back: INK.megaBack,
    belly: INK.megaBelly,
    line: -0.15,
    kind: KIND.wrinkled,
    finColor: INK.megaBack,
    pattern: mottle(16, 0.35, INK.black),
    ridges: [
      { from: 0.08, to: -0.06, height: 0.06, peak: 0.5, sweep: 0.7, rays: 1 },
      { from: -0.17, to: -0.23, height: 0.028, peak: 0.4, sweep: 0.8, rays: 1 },
      {
        from: -0.2,
        to: -0.25,
        height: 0.028,
        peak: 0.4,
        sweep: 0.8,
        below: true,
        rays: 1,
      },
    ],
    tail: { length: 0.19, span: 0.12, fork: 0.5, upper: 0.55 },
    paired: [
      {
        at: [
          [0.2, -0.05, 0.1],
          [0.12, -0.06, 0.092],
          [0.04, -0.11, 0.31],
          [0.0, -0.11, 0.28],
        ],
        rays: 1,
        thin: 0.2,
      },
      {
        at: [
          [-0.09, -0.07, 0.04],
          [-0.14, -0.065, 0.04],
          [-0.15, -0.1, 0.1],
          [-0.18, -0.09, 0.08],
        ],
        rays: 1,
        thin: 0.2,
      },
    ],
    eye: { at: [0.395, 0.022, 0.108], radius: 0.011, iris: INK.eyeDark, pupil: 0.6 },
    relief: (u, _, side) => {
      // Five gill slits behind the jaw.
      const slit = Math.sin((u - 0.27) * 260)
      return u > 0.27 && u < 0.36 ? -0.025 * smooth(0.7, 1, slit) * Math.abs(side) : 0
    },
  })
  jaw(
    b,
    [
      [0.485, 0.002, -0.022, 0.03],
      [0.46, 0, -0.045, 0.1],
      [0.36, -0.018, -0.085, 0.13],
      [0.24, -0.045, -0.105, 0.115],
    ],
    { color: mix(INK.megaBelly, INK.megaBack, 0.25), kind: KIND.wrinkled, wet: 0.5 },
    INK.pale,
  )
  // The pale band above the lip, shown when the mouth opens.
  b.tube(
    [
      [0.32, -0.014, 0.121],
      [0.44, 0.008, 0.1],
      [0.478, 0.012, 0],
      [0.44, 0.008, -0.1],
      [0.32, -0.014, -0.121],
    ],
    () => 0.0055,
    { color: INK.megaBelly, wet: 0.7 },
    40,
    8,
  )
}

export function greenlandShark(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.5, 0.012, -0.014, 0.02],
    [0.47, 0.045, -0.042, 0.052],
    [0.37, 0.078, -0.07, 0.078],
    [0.2, 0.1, -0.1, 0.094],
    [0, 0.1, -0.1, 0.09],
    [-0.18, 0.075, -0.074, 0.064],
    [-0.31, 0.045, -0.04, 0.032],
    [-0.38, 0.034, -0.026, 0.018],
  ]
  fish(b, {
    rows,
    back: INK.sharkGrey,
    belly: mix(INK.sharkGrey, INK.sharkPale, 0.35),
    kind: KIND.wrinkled,
    wet: 0.35,
    finColor: INK.sharkGrey,
    pattern: (u, up, base) =>
      mix(
        mix(base, INK.black, 0.5 * noise2(u * 9 + 3, up * 3 + 8)),
        INK.sharkPale,
        0.55 * smooth(0.6, 0.85, noise2(u * 30, up * 9 + 30)),
      ),
    mouth: { back: 0.37, y: -0.028, drop: 0.1 },
    ridges: [
      { from: 0.1, to: 0, height: 0.045, peak: 0.45, sweep: 0.9, rays: 1 },
      { from: -0.19, to: -0.26, height: 0.032, peak: 0.45, sweep: 0.9, rays: 1 },
    ],
    tail: { length: 0.15, span: 0.13, fork: 0.42, upper: 0.32 },
    paired: [
      {
        at: [
          [0.24, -0.05, 0.085],
          [0.16, -0.06, 0.085],
          [0.12, -0.1, 0.2],
          [0.07, -0.1, 0.18],
        ],
        rays: 1,
        thin: 0.1,
      },
      {
        at: [
          [-0.13, -0.07, 0.04],
          [-0.19, -0.065, 0.04],
          [-0.19, -0.1, 0.09],
          [-0.22, -0.095, 0.08],
        ],
        rays: 1,
        thin: 0.1,
      },
    ],
    eye: { at: [0.41, 0.022, 0.066], radius: 0.0105, iris: INK.eyeSilver, pupil: 0.45 },
    relief: (u, _, side) =>
      u > 0.25 && u < 0.33
        ? -0.03 * smooth(0.75, 1, Math.sin(u * 420)) * Math.abs(side)
        : 0,
  })
  // The small parasite that often hangs from its eye.
  for (const s of [-1, 1]) {
    b.tube(
      [
        [0.41, 0.022, s * 0.076],
        [0.396, 0.0, s * 0.083],
        [0.375, -0.02, s * 0.088],
      ],
      (u) => 0.0022 + 0.0022 * smooth(0.5, 1, u),
      { color: INK.bone, wet: 0.7, sway: (u) => u * 0.5, phase: s },
      14,
      6,
    )
  }
}

export function frilledShark(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.5, 0.012, -0.002, 0.016],
    [0.48, 0.026, -0.008, 0.032],
    [0.42, 0.036, -0.022, 0.04],
    [0.32, 0.04, -0.038, 0.04],
    [0.12, 0.042, -0.044, 0.038],
    [-0.1, 0.04, -0.042, 0.032],
    [-0.28, 0.03, -0.03, 0.02],
    [-0.42, 0.016, -0.014, 0.008],
  ]
  fish(b, {
    rows,
    back: INK.frill,
    belly: mix(INK.frill, INK.sharkPale, 0.15),
    kind: KIND.wrinkled,
    finColor: INK.frill,
    detail: [140, 36],
    pattern: mottle(20, 0.4, INK.black),
    ridges: [
      { from: -0.17, to: -0.28, height: 0.035, peak: 0.6, sweep: 0.9, rays: 1 },
      {
        from: -0.12,
        to: -0.3,
        height: 0.045,
        peak: 0.6,
        sweep: 0.8,
        below: true,
        rays: 1,
      },
      { from: -0.3, to: -0.46, height: 0.02, peak: 0.6, sweep: 0.6, rays: 1 },
      {
        from: -0.32,
        to: -0.46,
        height: 0.045,
        peak: 0.35,
        sweep: 0.7,
        below: true,
        rays: 1,
      },
    ],
    tail: { length: 0.08, span: 0.02, fork: 0.1, upper: 0.2 },
    paired: [
      {
        at: [
          [0.28, -0.028, 0.034],
          [0.23, -0.03, 0.034],
          [0.2, -0.05, 0.1],
          [0.16, -0.05, 0.09],
        ],
        rays: 1,
        thin: 0.2,
      },
    ],
    eye: {
      at: [0.445, 0.014, 0.035],
      radius: 0.0085,
      iris: INK.eyeSilver,
      pupil: 0.55,
    },
  })
  jaw(
    b,
    [
      [0.498, 0.001, -0.007, 0.012],
      [0.475, 0, -0.015, 0.032],
      [0.42, -0.006, -0.03, 0.041],
      [0.35, -0.02, -0.039, 0.04],
    ],
    { color: INK.frill, kind: KIND.wrinkled, wet: 0.5 },
    INK.pale,
  )
  for (let row = 0; row < 11; row += 1) {
    teeth(
      b,
      2,
      (t) => {
        const x = lerp(0.49, 0.41, row / 10)
        const z = 0.01 + 0.026 * smooth(0.5, 0.45, x)
        const y = t * 0.0015
        return { root: [x, y, z], tip: [x - 0.007, y + 0.007, z * 0.8] }
      },
      0.0016,
      1,
    )
  }
  // Six pairs of ragged red gills; the first pair meets under the throat.
  for (let g = 0; g < 6; g += 1) {
    const x = 0.36 - g * 0.017
    const [, top, bottom, w] = sectionAt(rows, x)
    b.surface(
      60,
      5,
      (u, v) => {
        const a = lerp(-0.4, Math.PI + 0.4, u)
        const ragged = 0.012 * v * (0.75 + 0.5 * hash(Math.floor(u * 30) + g * 9))
        const k = 1.03 + v * 0.16
        return [
          x - ragged - 0.004 * v,
          (top + bottom) / 2 - Math.sin(a) * ((top - bottom) / 2) * k,
          Math.cos(a) * w * k,
        ]
      },
      {
        color: (_, v) => mix(INK.frill, INK.frillGill, smooth(0.25, 0.9, v)),
        wet: 0.8,
        thin: (_, v) => 0.7 * v,
        sway: (_, v) => 0.25 * v,
        phase: (u) => u * 9 + g,
      },
    )
  }
}

export function viperfish(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.44, 0.03, 0.008, 0.012],
    [0.42, 0.048, -0.002, 0.026],
    [0.37, 0.055, -0.03, 0.033],
    [0.28, 0.05, -0.05, 0.034],
    [0.1, 0.046, -0.05, 0.03],
    [-0.12, 0.036, -0.038, 0.022],
    [-0.3, 0.02, -0.02, 0.012],
    [-0.42, 0.012, -0.01, 0.006],
  ]
  fish(b, {
    rows,
    back: INK.viper,
    belly: INK.viperSide,
    line: 0.2,
    wet: 0.85,
    finColor: INK.pale,
    gill: 0.31,
    // Six-sided scale marks run along the silver sides.
    pattern: (u, up, base) =>
      mix(
        base,
        INK.black,
        0.55 *
          smooth(0.82, 0.98, Math.abs(Math.sin(u * 95 + Math.floor(up * 5) * 1.57))) *
          smooth(-0.9, -0.2, up),
      ),
    ridges: [
      { from: 0.27, to: 0.21, height: 0.05, peak: 0.3, sweep: 0.6, rays: 6 },
      {
        from: -0.29,
        to: -0.37,
        height: 0.035,
        peak: 0.3,
        sweep: 0.7,
        below: true,
        rays: 8,
      },
    ],
    tail: { length: 0.1, span: 0.055, fork: 0.65 },
    paired: [
      {
        at: [
          [0.27, -0.035, 0.03],
          [0.25, -0.042, 0.03],
          [0.15, -0.07, 0.1],
          [0.13, -0.085, 0.08],
        ],
      },
      {
        at: [
          [0.05, -0.045, 0.02],
          [0.03, -0.046, 0.02],
          [-0.06, -0.11, 0.06],
          [-0.08, -0.1, 0.05],
        ],
      },
    ],
    eye: {
      at: [0.375, 0.026, 0.029],
      radius: 0.0165,
      iris: INK.eyeSilver,
      pupil: 0.55,
    },
  })
  jaw(
    b,
    [
      [0.472, 0.012, 0.002, 0.008],
      [0.44, 0, -0.016, 0.026],
      [0.38, -0.02, -0.038, 0.034],
      [0.32, -0.035, -0.054, 0.032],
    ],
    { color: INK.viper, wet: 0.8 },
    INK.mouth,
  )
  // Fangs too long to fit in the mouth: they slide past the eyes.
  teeth(
    b,
    5,
    (t) => ({
      root: [lerp(0.466, 0.38, t), lerp(0.008, -0.018, t), lerp(0.008, 0.032, t)],
      tip: [lerp(0.45, 0.375, t), lerp(0.082, 0.006, t ** 0.5), lerp(0.021, 0.036, t)],
    }),
    0.0042,
    1,
  )
  teeth(
    b,
    4,
    (t) => ({
      root: [lerp(0.435, 0.38, t), lerp(0.006, -0.006, t), lerp(0.012, 0.03, t)],
      tip: [lerp(0.425, 0.375, t), lerp(-0.045, -0.026, t), lerp(0.02, 0.034, t)],
    }),
    0.0032,
  )
  // The first back ray bends over the head with a light at its tip.
  b.tube(
    [
      [0.275, 0.045, 0],
      [0.27, 0.12, 0],
      [0.32, 0.18, 0.004],
      [0.4, 0.17, 0.008],
      [0.445, 0.12, 0.01],
    ],
    (u) => 0.0022 * (1 - 0.6 * u),
    { color: INK.pale, wet: 0.7, sway: (u) => u * 1.3, thin: 0.6 },
    44,
    6,
  )
  b.ball(
    [0.447, 0.115, 0.01],
    [0.0065, 0.009, 0.0065],
    { color: INK.lens, glow: 1, order: 0.5, wet: 1, sway: 1.3 },
    8,
    10,
  )
  lights(
    b,
    24,
    (t) => [lerp(0.32, -0.36, t), lerp(-0.047, -0.012, t), lerp(0.02, 0.006, t)],
    0.0042,
  )
  lights(
    b,
    20,
    (t) => [lerp(0.28, -0.24, t), lerp(-0.03, -0.012, t), lerp(0.031, 0.013, t)],
    0.0036,
  )
}

export function blackSwallower(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.5, 0.03, 0.014, 0.012],
    [0.47, 0.055, 0.002, 0.036],
    [0.38, 0.072, -0.03, 0.045],
    [0.24, 0.07, -0.02, 0.04],
    [0.04, 0.062, -0.01, 0.032],
    [-0.15, 0.048, -0.008, 0.022],
    [-0.32, 0.032, 0.002, 0.012],
    [-0.42, 0.026, 0.008, 0.007],
  ]
  fish(b, {
    rows,
    back: INK.swallower,
    belly: INK.swallower,
    kind: KIND.smooth,
    wet: 0.75,
    finColor: mix(INK.swallower, INK.pale, 0.2),
    gill: 0.28,
    ridges: [
      { from: 0.24, to: 0.1, height: 0.05, peak: 0.3, sweep: 0.8, spiky: 9 },
      { from: 0.06, to: -0.32, height: 0.045, peak: 0.2, sweep: 0.8, rays: 26 },
      {
        from: -0.12,
        to: -0.34,
        height: 0.04,
        peak: 0.2,
        sweep: 0.8,
        below: true,
        rays: 20,
      },
    ],
    tail: { length: 0.1, span: 0.06, fork: 0.6 },
    paired: [
      {
        at: [
          [0.24, 0.015, 0.038],
          [0.22, 0.0, 0.038],
          [0.09, -0.01, 0.12],
          [0.07, -0.03, 0.1],
        ],
      },
    ],
    eye: { at: [0.42, 0.045, 0.038], radius: 0.0115, iris: INK.eyeSilver, pupil: 0.55 },
  })
  jaw(
    b,
    [
      [0.505, 0.012, 0, 0.01],
      [0.47, 0.002, -0.018, 0.036],
      [0.38, -0.022, -0.05, 0.046],
      [0.28, -0.02, -0.06, 0.04],
    ],
    { color: INK.swallower, wet: 0.75 },
    INK.mouth,
  )
  teeth(
    b,
    9,
    (t) => ({
      root: [lerp(0.49, 0.34, t), lerp(0.016, -0.02, t), lerp(0.014, 0.042, t)],
      tip: [lerp(0.486, 0.33, t), lerp(-0.012, -0.034, t), lerp(0.016, 0.04, t)],
    }),
    0.0026,
  )
  // The stretched stomach, thin enough to show the fish inside.
  b.surface(
    60,
    40,
    (u, v) => {
      const a = v * TAU
      const along = Math.sin(u * Math.PI)
      const r = along ** 0.62
      return [
        lerp(0.3, -0.17, u),
        -0.008 - 0.13 * along - Math.cos(a) * r * 0.125 + 0.01 * noise2(u * 9, v * 9),
        Math.sin(a) * r * 0.105,
      ]
    },
    {
      color: (u, v) =>
        mix(
          INK.swallowerBelly,
          INK.swallower,
          0.75 * smooth(0.55, 0.8, noise2(u * 24, v * 16)),
        ),
      kind: KIND.smooth,
      wet: 0.9,
      thin: 0.9,
      sway: 0.12,
    },
    true,
  )
}

export function whalefish(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.47, 0.03, 0.004, 0.018],
    [0.44, 0.062, -0.012, 0.05],
    [0.33, 0.092, -0.06, 0.066],
    [0.2, 0.1, -0.09, 0.068],
    [0.04, 0.096, -0.09, 0.062],
    [-0.12, 0.07, -0.066, 0.044],
    [-0.26, 0.038, -0.034, 0.022],
    [-0.35, 0.03, -0.026, 0.012],
  ]
  fish(b, {
    rows,
    back: INK.whalefish,
    belly: mix(INK.whalefish, INK.black, 0.15),
    kind: KIND.wrinkled,
    wet: 0.6,
    finColor: mix(INK.whalefish, INK.pale, 0.12),
    gill: 0.22,
    // Big open pores of the lateral line feel moving water.
    relief: (u, up, side) => {
      const pore = smooth(0.5, 1, Math.sin(u * 120))
      return u > 0.2 && u < 0.92
        ? -0.09 * pore * smooth(0.2, 0.05, Math.abs(up - 0.18)) * Math.abs(side)
        : 0
    },
    ridges: [
      { from: -0.1, to: -0.27, height: 0.09, peak: 0.35, sweep: 0.7, rays: 14 },
      {
        from: -0.1,
        to: -0.27,
        height: 0.085,
        peak: 0.35,
        sweep: 0.7,
        below: true,
        rays: 14,
      },
    ],
    tail: { length: 0.15, span: 0.09, fork: 0.12 },
    paired: [
      {
        at: [
          [0.16, -0.02, 0.064],
          [0.14, -0.045, 0.062],
          [0.05, -0.03, 0.12],
          [0.04, -0.06, 0.11],
        ],
      },
    ],
    eye: { at: [0.395, 0.055, 0.052], radius: 0.0075, iris: INK.eyeDark, pupil: 0.6 },
  })
  jaw(
    b,
    [
      [0.485, 0, -0.012, 0.018],
      [0.45, -0.012, -0.034, 0.054],
      [0.34, -0.045, -0.078, 0.07],
      [0.23, -0.07, -0.098, 0.064],
    ],
    { color: INK.whalefish, kind: KIND.wrinkled, wet: 0.6 },
    INK.mouth,
  )
}

export function cuskEel(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.5, 0.012, -0.02, 0.016],
    [0.475, 0.05, -0.05, 0.046],
    [0.4, 0.08, -0.07, 0.066],
    [0.28, 0.092, -0.088, 0.07],
    [0.12, 0.08, -0.08, 0.052],
    [-0.1, 0.055, -0.052, 0.03],
    [-0.3, 0.03, -0.028, 0.014],
    [-0.5, 0.006, -0.004, 0.003],
  ]
  fish(b, {
    rows,
    back: INK.cuskEel,
    belly: mix(INK.cuskEel, INK.white, 0.35),
    kind: KIND.smooth,
    wet: 0.6,
    finColor: mix(INK.cuskEel, INK.pale, 0.4),
    detail: [130, 40],
    gill: 0.25,
    pattern: mottle(18, 0.18, INK.mouth),
    mouth: { back: 0.36, y: -0.02, drop: 0.16 },
    ridges: [
      {
        from: 0.2,
        to: -0.49,
        height: 0.034,
        peak: 0.12,
        sweep: 0.8,
        rays: 60,
        sway: 0.5,
      },
      {
        from: 0.04,
        to: -0.49,
        height: 0.032,
        peak: 0.12,
        sweep: 0.8,
        below: true,
        rays: 50,
        sway: 0.5,
      },
    ],
    paired: [
      {
        at: [
          [0.23, -0.01, 0.066],
          [0.21, -0.045, 0.066],
          [0.11, -0.03, 0.14],
          [0.1, -0.07, 0.12],
        ],
      },
    ],
    eye: { at: [0.42, 0.032, 0.052], radius: 0.0075, iris: INK.eyeDark, pupil: 0.5 },
  })
  // Two thin belly fins under the chin feel the mud.
  for (const s of [-1, 1]) {
    b.tube(
      [
        [0.36, -0.07, s * 0.012],
        [0.33, -0.12, s * 0.03],
        [0.27, -0.15, s * 0.045],
      ],
      (u) => 0.0032 * (1 - 0.7 * u),
      { color: INK.cuskEel, wet: 0.7, sway: (u) => u, phase: s },
      18,
      6,
    )
  }
}

export function tripodFish(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.36, 0.236, 0.224, 0.012],
    [0.335, 0.25, 0.206, 0.03],
    [0.26, 0.262, 0.194, 0.04],
    [0.12, 0.265, 0.19, 0.038],
    [-0.04, 0.255, 0.198, 0.03],
    [-0.18, 0.243, 0.21, 0.018],
    [-0.27, 0.238, 0.216, 0.01],
  ]
  fish(b, {
    rows,
    back: INK.tripod,
    belly: mix(INK.tripod, INK.white, 0.3),
    finColor: mix(INK.tripod, INK.white, 0.35),
    wet: 0.6,
    gill: 0.2,
    mouth: { back: 0.29, y: 0.226, drop: 0.12 },
    pattern: (u, up, base) =>
      mix(
        base,
        INK.black,
        0.4 * smooth(0.3, 0.9, Math.sin(u * 34)) + 0.15 * noise2(u * 40, up * 9),
      ),
    ridges: [
      { from: 0.06, to: -0.05, height: 0.1, peak: 0.25, sweep: 0.5, rays: 10 },
      {
        from: -0.06,
        to: -0.14,
        height: 0.06,
        peak: 0.25,
        sweep: 0.5,
        below: true,
        rays: 8,
      },
    ],
    tail: { length: 0.12, span: 0.07, fork: 0.45 },
    eye: { at: [0.32, 0.246, 0.026], radius: 0.0045, iris: INK.eyeDark, pupil: 0.5 },
  })
  const stilt: Skin = {
    color: (u) => mix(INK.white, INK.pale, u),
    wet: 0.7,
    thin: 0.5,
  }
  // It stands on two belly rays and one tail ray.
  for (const s of [-1, 1]) {
    b.tube(
      [
        [0.12, 0.2, s * 0.028],
        [0.15, 0.06, s * 0.09],
        [0.19, -0.12, s * 0.15],
        [0.22, -0.31, s * 0.19],
      ],
      (u) => 0.0048 * (1 - 0.55 * u) + 0.002 * smooth(0.94, 1, u),
      stilt,
      40,
      8,
    )
    // Long feelers catch the touch and taste of drifting food.
    for (let i = 0; i < 6; i += 1) {
      const lift = i / 5
      b.tube(
        [
          [0.2, 0.235, s * 0.04],
          [0.23, 0.3 + lift * 0.04, s * (0.08 + lift * 0.02)],
          [0.31, 0.35 + lift * 0.08, s * (0.13 + lift * 0.05)],
          [0.42, 0.35 + lift * 0.12, s * (0.17 + lift * 0.08)],
        ],
        (u) => 0.0022 * (1 - 0.7 * u),
        { ...stilt, sway: (u) => u, phase: (u) => u * 3 + i * 0.5 },
        26,
        5,
      )
    }
  }
  b.tube(
    [
      [-0.28, 0.218, 0],
      [-0.32, 0.1, 0],
      [-0.36, -0.1, 0.01],
      [-0.39, -0.31, 0.015],
    ],
    (u) => 0.0048 * (1 - 0.5 * u) + 0.002 * smooth(0.94, 1, u),
    stilt,
    40,
    8,
  )
}

/** Hadal snailfish: a soft pale body so thin that the liver shows through. */
export function snailfish(b: MeshBuilder, plump = 1): void {
  const w = plump
  const rows: Row[] = [
    [0.5, 0.01, -0.022, 0.03],
    [0.47, 0.05, -0.06, 0.07 * w],
    [0.39, 0.085, -0.09, 0.095 * w],
    [0.26, 0.1, -0.11, 0.1 * w],
    [0.1, 0.085, -0.088, 0.066 * w],
    [-0.1, 0.055, -0.052, 0.032],
    [-0.3, 0.028, -0.025, 0.012],
    [-0.48, 0.007, -0.004, 0.003],
  ]
  fish(b, {
    rows,
    back: INK.snailfish,
    belly: mix(INK.snailfish, INK.white, 0.3),
    kind: KIND.smooth,
    wet: 0.95,
    finColor: mix(INK.snailfish, INK.white, 0.3),
    detail: [120, 44],
    mouth: { back: 0.42, y: -0.03, drop: 0.1 },
    pattern: (u, up, base) => {
      const liver =
        smooth(0.2, 0.27, u) * smooth(0.46, 0.36, u) * smooth(0.25, -0.1, up)
      const muscle =
        0.18 *
        smooth(0.6, 1, Math.sin(u * 150 + Math.abs(up) * 5)) *
        smooth(0.4, 0.5, u)
      return mix(mix(base, INK.snailfishLiver, 0.7 * liver), INK.white, muscle)
    },
    ridges: [
      {
        from: 0.16,
        to: -0.47,
        height: 0.04,
        peak: 0.3,
        sweep: 0.6,
        rays: 50,
        sway: 0.6,
      },
      {
        from: 0.06,
        to: -0.47,
        height: 0.038,
        peak: 0.3,
        sweep: 0.6,
        below: true,
        rays: 44,
        sway: 0.6,
      },
    ],
    tail: { length: 0.05, span: 0.018, fork: -0.1 },
    paired: [
      {
        at: [
          [0.31, -0.015, 0.092 * w],
          [0.27, -0.075, 0.085 * w],
          [0.15, 0.0, 0.2],
          [0.1, -0.1, 0.15],
        ],
        rays: 18,
        thin: 0.95,
      },
    ],
    eye: { at: [0.43, 0.03, 0.074 * w], radius: 0.009, iris: INK.eyeDark, pupil: 0.8 },
  })
}

export function barreleye(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.44, -0.03, -0.055, 0.02],
    [0.41, -0.02, -0.085, 0.045],
    [0.33, -0.015, -0.11, 0.07],
    [0.22, 0.03, -0.122, 0.082],
    [0.1, 0.092, -0.12, 0.08],
    [-0.06, 0.09, -0.105, 0.066],
    [-0.2, 0.06, -0.066, 0.04],
    [-0.3, 0.04, -0.04, 0.02],
  ]
  fish(b, {
    rows,
    back: INK.barreleye,
    belly: mix(INK.barreleye, INK.silver, 0.12),
    wet: 0.65,
    finColor: mix(INK.barreleye, INK.pale, 0.16),
    gill: 0.17,
    mouth: { back: 0.4, y: -0.052, drop: 0.2 },
    ridges: [
      { from: -0.04, to: -0.2, height: 0.12, peak: 0.35, sweep: 0.7, rays: 14 },
      {
        from: -0.1,
        to: -0.24,
        height: 0.1,
        peak: 0.35,
        sweep: 0.7,
        below: true,
        rays: 12,
      },
    ],
    tail: { length: 0.18, span: 0.13, fork: 0.4 },
    paired: [
      {
        at: [
          [0.13, -0.05, 0.08],
          [0.09, -0.08, 0.076],
          [0.0, -0.04, 0.25],
          [-0.08, -0.08, 0.21],
        ],
        rays: 14,
      },
      {
        at: [
          [-0.0, -0.1, 0.045],
          [-0.05, -0.1, 0.045],
          [-0.1, -0.16, 0.16],
          [-0.17, -0.15, 0.12],
        ],
        rays: 10,
      },
    ],
  })
  // Two dark nose openings sit where other fish have eyes.
  for (const s of [-1, 1]) {
    b.ball([0.402, -0.032, s * 0.04], [0.013, 0.013, 0.007], {
      color: INK.black,
      wet: 0.9,
    })
    b.tube(
      Array.from({ length: 9 }, (_, i): Vec3 => {
        const a = (i / 8) * TAU
        return [0.402 + Math.cos(a) * 0.015, -0.032 + Math.sin(a) * 0.015, s * 0.044]
      }),
      () => 0.0024,
      { color: mix(INK.barreleye, INK.silver, 0.35), wet: 0.8 },
      18,
      6,
    )
    // The tube eyes turn together, from looking up to looking ahead.
    const x = 0.27
    const z = s * 0.037
    b.tube(
      [
        [x - 0.004, 0.012, z],
        [x, 0.045, z],
        [x + 0.004, 0.082, z],
      ],
      (u) => 0.031 - 0.004 * u,
      { color: mix(INK.silver, INK.barreleye, 0.7), wet: 0.8, part: 1 },
      14,
      20,
    )
    b.ball(
      [x + 0.004, 0.084, z],
      [0.0285, 0.024, 0.0285],
      { color: mix(INK.eyeGreen, INK.black, 0.35), wet: 1, thin: 0.9, part: 1 },
      14,
      20,
    )
  }
  // The clear shield is drawn last, so everything inside shows through it.
  b.surface(
    44,
    36,
    (u, v) => {
      const a = v * Math.PI
      const along = Math.sin(Math.PI * lerp(0.03, 0.97, u)) ** 0.55
      const x = lerp(0.42, 0.09, u)
      const base = lerp(-0.03, 0.06, u)
      return [
        x,
        base + Math.sin(a) * along * 0.118,
        Math.cos(a) * along * lerp(0.062, 0.084, smooth(0, 0.7, u)),
      ]
    },
    { color: INK.dome, kind: KIND.jelly, alpha: 0.07, wet: 1 },
  )
}

export function spermWhale(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.5, 0.045, -0.02, 0.03],
    [0.488, 0.075, -0.045, 0.058],
    [0.42, 0.092, -0.062, 0.07],
    [0.28, 0.096, -0.075, 0.076],
    [0.12, 0.092, -0.098, 0.082],
    [-0.06, 0.08, -0.086, 0.07],
    [-0.22, 0.055, -0.052, 0.042],
    [-0.34, 0.032, -0.022, 0.02],
    [-0.42, 0.016, -0.006, 0.01],
  ]
  fish(b, {
    rows,
    back: INK.spermWhale,
    belly: mix(INK.spermWhale, INK.sharkPale, 0.12),
    kind: KIND.wrinkled,
    wet: 0.4,
    finColor: INK.spermWhale,
    detail: [160, 56],
    power: 0.78,
    // Prune-like folds behind the head.
    relief: (u, up, side) =>
      0.012 *
      Math.sin(u * 150 + noise2(u * 14, up * 6) * 9) *
      smooth(0.32, 0.45, u) *
      smooth(1, 0.8, u) *
      (0.4 + 0.6 * Math.abs(side)),
    pattern: (u, up, base) => {
      // Round scars left by squid suckers, and long tooth marks.
      const ring = Math.abs(noise2(u * 34, up * 8) - 0.62)
      return mix(
        base,
        INK.sharkPale,
        0.5 * smooth(0.02, 0, ring) * smooth(0.4, 0.05, u),
      )
    },
    ridges: [
      { from: -0.14, to: -0.23, height: 0.018, peak: 0.45, sweep: 0.6, rays: 1 },
      {
        from: -0.23,
        to: -0.34,
        height: 0.009,
        peak: 0.5,
        sweep: 0.4,
        rays: 1,
        spiky: 4,
      },
    ],
    flukes: { length: 0.11, span: 0.15 },
    paired: [
      {
        at: [
          [0.17, -0.07, 0.066],
          [0.115, -0.075, 0.066],
          [0.12, -0.12, 0.135],
          [0.085, -0.12, 0.12],
        ],
        rays: 1,
        thin: 0.05,
      },
    ],
    eye: { at: [0.215, -0.042, 0.072], radius: 0.0052, iris: INK.eyeDark, pupil: 0.6 },
  })
  // The narrow jaw hangs under the great box of the head.
  jaw(
    b,
    [
      [0.435, -0.07, -0.078, 0.007],
      [0.4, -0.071, -0.083, 0.012],
      [0.3, -0.077, -0.092, 0.016],
      [0.2, -0.082, -0.1, 0.034],
    ],
    { color: mix(INK.spermJaw, INK.spermWhale, 0.3), kind: KIND.wrinkled, wet: 0.6 },
    INK.spermJaw,
  )
  teeth(
    b,
    14,
    (t) => ({
      root: [lerp(0.43, 0.29, t), lerp(-0.071, -0.078, t), lerp(0.006, 0.014, t)],
      tip: [lerp(0.429, 0.289, t), lerp(-0.06, -0.067, t), lerp(0.0075, 0.016, t)],
    }),
    0.0022,
    1,
  )
}

export function beakedWhale(b: MeshBuilder): void {
  const rows: Row[] = [
    [0.5, 0.004, -0.01, 0.01],
    [0.475, 0.02, -0.026, 0.024],
    [0.42, 0.062, -0.045, 0.045],
    [0.33, 0.084, -0.064, 0.064],
    [0.16, 0.095, -0.092, 0.082],
    [-0.02, 0.088, -0.09, 0.078],
    [-0.2, 0.06, -0.058, 0.05],
    [-0.34, 0.03, -0.022, 0.02],
    [-0.42, 0.014, -0.006, 0.01],
  ]
  fish(b, {
    rows,
    back: INK.beakedWhale,
    belly: mix(INK.beakedWhale, INK.beakedHead, 0.35),
    kind: KIND.smooth,
    wet: 0.5,
    finColor: INK.beakedWhale,
    detail: [240, 96],
    // A pale head, and white lines raked by the teeth of other whales.
    pattern: (u, up, base) => {
      const pale = mix(base, INK.beakedHead, 0.85 * smooth(0.36, 0.16, u - 0.06 * up))
      const lines = Math.abs(Math.sin(u * 46 + up * 9 + noise2(u * 5, up * 3) * 8))
      const spots = smooth(0.8, 0.86, noise2(u * 40 + 50, up * 10 + 7))
      return mix(
        pale,
        INK.beakedHead,
        0.65 *
          Math.max(
            smooth(0.03, 0, lines) * smooth(0.45, 0.6, noise2(u * 9, up * 3)),
            spots,
          ),
      )
    },
    mouth: { back: 0.44, y: -0.008, drop: 0.06 },
    ridges: [
      { from: -0.11, to: -0.19, height: 0.042, peak: 0.55, sweep: 0.9, rays: 1 },
    ],
    flukes: { length: 0.11, span: 0.13 },
    paired: [
      {
        at: [
          [0.24, -0.055, 0.06],
          [0.2, -0.06, 0.062],
          [0.16, -0.095, 0.12],
          [0.14, -0.095, 0.105],
        ],
        rays: 1,
        thin: 0.05,
      },
    ],
    eye: { at: [0.365, 0.0, 0.056], radius: 0.0055, iris: INK.eyeDark, pupil: 0.6 },
  })
}

export function leatherback(b: MeshBuilder): void {
  const spots = (u: number, v: number, base: Vec3) =>
    mix(
      base,
      INK.leatherbackSpot,
      0.8 * smooth(0.72, 0.8, noise2(u * 44 + 5, v * 30 + 11)),
    )
  // The shell is leather over bone, with seven long ridges.
  b.surface(
    150,
    130,
    (u, v) => {
      const a = v * TAU
      const top = Math.sin(a) > 0
      const w =
        0.235 * Math.sin(Math.PI * Math.min(u * 0.82 + 0.17, 1)) ** 0.75 * (1 - u ** 7)
      const ridges = top ? 1 + 0.035 * Math.abs(Math.cos(a * 4)) ** 9 : 1
      return [
        lerp(0.27, -0.42, u),
        Math.sin(a) * w * (top ? 0.5 : 0.3) * ridges - 0.02 * u,
        Math.cos(a) * w * ridges,
      ]
    },
    {
      color: (u, v) =>
        spots(u, v * 2, mix(INK.leatherback, INK.leatherbackSpot, v > 0.5 ? 0.45 : 0)),
      kind: KIND.wrinkled,
      wet: 0.55,
    },
    true,
  )
  b.body(
    [
      [0.5, 0.012, -0.006, 0.012],
      [0.48, 0.034, -0.022, 0.032],
      [0.42, 0.056, -0.04, 0.05],
      [0.35, 0.056, -0.045, 0.054],
      [0.25, 0.05, -0.05, 0.075],
    ],
    {
      color: (u, up) =>
        mix(
          spots(u, up * 0.5, INK.leatherback),
          INK.snailfish,
          0.7 * smooth(0.18, 0.08, Math.hypot(u - 0.42, (up - 0.95) * 0.8)),
        ),
      kind: KIND.wrinkled,
      wet: 0.5,
    },
    { nu: 40, nv: 28 },
  )
  eyes(b, [0.432, 0.016, 0.043], 0.0105, INK.eyeDark, INK.leatherback, { pupil: 0.65 })
  for (const s of [-1, 1]) {
    // Front flippers as long as half the body.
    for (const [root, tip, chord, power] of [
      [[0.2, -0.005, s * 0.16], [-0.06, -0.06, s * 0.6], 0.11, 1],
      [[-0.32, -0.02, s * 0.1], [-0.46, -0.05, s * 0.24], 0.09, 0.3],
    ] as const) {
      for (const side of [1, -1]) {
        b.surface(
          30,
          14,
          (u, v) => {
            const p = mix(root, tip, u)
            const c = chord * (1 - u) ** 0.45 * (0.75 + 0.35 * Math.sin(u * 2.6))
            return [
              p[0] + (0.5 - v) * c + 0.07 * Math.sin(u * Math.PI) * power,
              p[1] + side * 0.018 * (1 - u * 0.8) * Math.sin(v * Math.PI),
              p[2],
            ]
          },
          {
            color: (u, v) => spots(u * 0.6, v * 0.3, INK.leatherback),
            kind: KIND.wrinkled,
            wet: 0.5,
            flap: (u) => u ** 1.25 * power,
            phase: (u) => u * 0.8,
          },
        )
      }
    }
  }
}
