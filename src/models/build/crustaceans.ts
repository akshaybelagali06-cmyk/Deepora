import { KIND, hash, lerp, mix, noise2, smooth, spline } from '../kit'
import type { MeshBuilder, Skin, Vec3 } from '../kit'
import { INK } from '../palette'

const TAU = Math.PI * 2

/** A jointed leg: straight parts, swollen joints, and a pointed end. */
export function leg(
  b: MeshBuilder,
  joints: readonly Vec3[],
  radius: number,
  skin: Skin,
  taper = 0.75,
): void {
  const last = joints.length - 1
  for (let i = 0; i < last; i += 1) {
    const from = i / last
    const to = (i + 1) / last
    const size = (u: number) => radius * (1 - taper * lerp(from, to, u))
    b.tube(
      [joints[i], mix(joints[i], joints[i + 1], 0.5), joints[i + 1]],
      (u) =>
        size(u) *
        (0.82 + 0.3 * Math.sin(Math.PI * u) ** 0.6 + 0.16 * smooth(0.8, 0.97, u)),
      { ...skin, sway: (u) => 0.9 * lerp(from, to, u) },
      9,
      8,
    )
    if (i > 0) {
      const r = size(0) * 1.06
      b.ball(joints[i], [r, r, r], { ...skin, sway: 0.9 * from }, 6, 8)
    }
  }
}

interface AmphipodPlan {
  color: Vec3
  band: Vec3
  alpha?: number
  eye: { size: number; iris: Vec3; big?: boolean }
  /** Curve of the back, 0 straight to 1 strongly bent. */
  bend?: number
  /** Depth of the body, compared with its length. */
  deep?: number
  legs?: number
  claws?: number
  antennae?: number
  spikes?: boolean
}

/** Side-flattened armour in overlapping plates, seven pairs of legs, two pairs of feelers. */
function amphipod(b: MeshBuilder, p: AmphipodPlan): void {
  const kind = p.alpha === undefined ? KIND.shell : KIND.jelly
  const base: Skin = {
    color: p.color,
    kind,
    alpha: p.alpha ?? 1,
    wet: 0.75,
    thin: 0.35,
  }
  const bend = p.bend ?? 0.5
  const deep = (p.deep ?? 0.2) / 2
  const middle = (t: number): Vec3 => {
    const a = (t - 0.35) * bend * 2.6
    return [
      0.36 - 0.78 * t + 0.05 * Math.sin(a),
      0.1 - 0.3 * bend * (t - 0.35) ** 2 * 1.9,
      0,
    ]
  }
  const half = (t: number) => deep * Math.sin(Math.PI * (0.16 + 0.74 * t)) ** 0.75
  const slope = (t: number) => {
    const a = middle(Math.max(t - 0.02, 0))
    const c = middle(Math.min(t + 0.02, 1))
    return Math.atan2(a[1] - c[1], a[0] - c[0])
  }
  const cross = (t: number, up: number, out: number): Vec3 => {
    const [x, y] = middle(t)
    const s = slope(t)
    return [x - Math.sin(s) * up, y + Math.cos(s) * up, out]
  }
  const plates = 13
  if (p.alpha !== undefined) {
    b.tube(
      [middle(0.04), middle(0.3), middle(0.55), middle(0.8)],
      (u) => 0.022 * (1 - 0.5 * u),
      { color: INK.gland, wet: 0.9 },
      30,
      8,
    )
  }
  for (let i = 0; i < plates; i += 1) {
    const from = i / plates
    const span = 1.24 / plates
    b.surface(
      8,
      26,
      (u, v) => {
        const t = Math.min(from + u * span, 1)
        const a = lerp(-0.3, Math.PI + 0.3, v)
        const flare = 1 + 0.09 * u
        const h = half(t) * flare
        const spike = p.spikes
          ? 0.035 * smooth(0.6, 1, u) * Math.exp(-((a - Math.PI / 2) ** 2) * 60)
          : 0
        return cross(t, Math.sin(a) * h + spike, Math.cos(a) * h * 0.62)
      },
      {
        ...base,
        color: (u, v) =>
          mix(
            mix(p.color, p.band, 0.55 * smooth(0.55, 1, u)),
            INK.white,
            0.18 * noise2(v * 9 + i, u * 3),
          ),
      },
    )
    // Side plates shield the legs and gills.
    if (i > 0 && i < 9) {
      for (const s of [-1, 1]) {
        const t = from + span * 0.5
        b.surface(
          8,
          8,
          (u, v) => {
            const w = 0.036 * (1 - 0.5 * u ** 3)
            const h = half(t)
            const [x, y] = cross(t, -h * 0.18 - u * h * 1.05, 0)
            return [x + (v - 0.5) * 2 * w, y, s * (h * 0.6 + 0.012 * Math.sin(u * 2.6))]
          },
          { ...base, color: mix(p.color, p.band, 0.25) },
        )
      }
    }
  }
  // Head.
  const h0 = half(0.02)
  b.ball(
    [middle(0)[0] + 0.012, middle(0)[1] - 0.008, 0],
    [0.05, h0 * 0.96, h0 * 0.62],
    base,
    16,
    20,
  )
  for (const s of [-1, 1]) {
    const { size, iris, big } = p.eye
    if (big) {
      b.ball(
        [middle(0)[0] + 0.02, middle(0)[1] + 0.012, s * h0 * 0.42],
        [0.055, h0 * 0.8, h0 * 0.36],
        { color: iris, wet: 1 },
        18,
        20,
      )
    } else {
      b.ball(
        [middle(0)[0] + 0.028, middle(0)[1] + 0.006, s * h0 * 0.52],
        [size, size * 1.5, size * 0.45],
        { color: iris, wet: 1 },
        10,
        12,
      )
    }
    const head = middle(0)
    const l = p.antennae ?? 0.3
    for (const [lift, reach] of [
      [0.03, 1],
      [-0.012, 0.8],
    ] as const) {
      b.tube(
        [
          [head[0] + 0.05, head[1] + lift * 0.6, s * 0.016],
          [head[0] + 0.05 + l * 0.3 * reach, head[1] + lift + 0.03 * reach, s * 0.05],
          [head[0] + 0.05 + l * 0.7 * reach, head[1] + lift, s * 0.1],
          [head[0] + 0.05 + l * reach, head[1] + lift - 0.06, s * 0.14],
        ],
        (u) => 0.0085 * (1 - 0.86 * u) * (1 + 0.12 * Math.sin(u * 110)),
        {
          ...base,
          alpha: 1,
          kind: KIND.shell,
          sway: (u) => 0.9 * u,
          phase: s + lift * 30,
        },
        44,
        7,
      )
    }
    const count = 7
    const size2 = p.legs ?? 1
    for (let i = 0; i < count; i += 1) {
      const t = 0.09 + i * 0.077
      const h = half(t)
      const root = cross(t, -h * 0.75, s * h * 0.5)
      const front = i < 4
      const d = front ? 1 : -1
      const l2 = 0.19 * size2 * (front ? 0.85 + 0.05 * i : 1 + 0.12 * (i - 4))
      const skin: Skin = {
        ...base,
        alpha: 1,
        kind: KIND.shell,
        phase: i * 0.9 + (s > 0 ? 0 : 1.6),
      }
      if (i < 2) {
        // Two pairs of grabbing claws.
        const c = p.claws ?? 1
        const wrist: Vec3 = [root[0] + 0.07 * c, root[1] - 0.075, root[2] * 1.1]
        leg(
          b,
          [root, [root[0] + 0.01, root[1] - 0.06, root[2] * 1.2], wrist],
          0.0125 * c,
          skin,
          0.1,
        )
        b.ball(
          [wrist[0] + 0.022 * c, wrist[1] + 0.008, wrist[2]],
          [0.031 * c, 0.021 * c, 0.014 * c],
          { ...skin, sway: 0.9 },
          12,
          12,
        )
        b.tube(
          [
            [wrist[0] + 0.044 * c, wrist[1] + 0.018 * c, wrist[2]],
            [wrist[0] + 0.046 * c, wrist[1] - 0.012 * c, wrist[2]],
            [wrist[0] + 0.024 * c, wrist[1] - 0.022 * c, wrist[2]],
          ],
          (u) => 0.006 * c * (1 - 0.85 * u),
          { ...skin, color: p.band, sway: 0.9 },
          12,
          7,
        )
      } else {
        leg(
          b,
          [
            root,
            [root[0] + d * l2 * 0.32, root[1] - l2 * 0.22, root[2] + s * 0.035],
            [root[0] + d * l2 * 0.42, root[1] - l2 * 0.55, root[2] + s * 0.055],
            [root[0] + d * l2 * 0.2, root[1] - l2 * 0.86, root[2] + s * 0.06],
            [root[0] + d * l2 * 0.28, root[1] - l2 * 1.08, root[2] + s * 0.062],
          ],
          0.0125,
          skin,
        )
      }
    }
    // Swimming legs under the tail, then three pairs of tail spikes.
    for (let i = 0; i < 3; i += 1) {
      const t = 0.64 + i * 0.075
      const root = cross(t, -half(t) * 0.6, s * half(t) * 0.4)
      for (const f of [-1, 1]) {
        b.tube(
          [
            root,
            [root[0] - 0.02 + f * 0.01, root[1] - 0.05, root[2] + s * 0.014],
            [root[0] - 0.05 + f * 0.022, root[1] - 0.105, root[2] + s * 0.02],
          ],
          (u) => 0.0085 * (1 - 0.7 * u),
          {
            ...base,
            alpha: 1,
            kind: KIND.shell,
            thin: 0.6,
            flap: (u) => u,
            sway: (u) => 0.8 * u,
            phase: i * 1.1,
          },
          10,
          6,
        )
      }
      const t2 = 0.88 + i * 0.045
      const tail = cross(Math.min(t2, 1), -half(Math.min(t2, 1)) * 0.3, s * 0.014)
      b.tube(
        [
          tail,
          [tail[0] - 0.05, tail[1] - 0.02, tail[2] + s * 0.01],
          [tail[0] - 0.1, tail[1] - 0.025, tail[2] + s * 0.018],
        ],
        (u) => 0.0075 * (1 - 0.8 * u),
        { ...base, alpha: 1, kind: KIND.shell },
        9,
        6,
      )
    }
  }
}

export const crystalAmphipod = (b: MeshBuilder) =>
  amphipod(b, {
    color: INK.crystal,
    band: INK.crystal,
    alpha: 0.3,
    eye: { size: 0.02, iris: mix(INK.amphipodRed, INK.gland, 0.5), big: true },
    deep: 0.3,
    bend: 0.35,
    antennae: 0.12,
    legs: 1.15,
  })
export const scavengerAmphipod = (b: MeshBuilder) =>
  amphipod(b, {
    color: INK.amphipodRed,
    band: mix(INK.amphipodRed, INK.gland, 0.5),
    eye: { size: 0.013, iris: INK.eyeDark },
    deep: 0.27,
    bend: 0.6,
    antennae: 0.16,
  })
export const supergiantAmphipod = (b: MeshBuilder) =>
  amphipod(b, {
    color: INK.amphipodPale,
    band: INK.amphipod,
    eye: { size: 0.012, iris: INK.amphipodRed },
    deep: 0.27,
    bend: 0.42,
    antennae: 0.3,
    legs: 1.15,
  })
export const dulcibella = (b: MeshBuilder) =>
  amphipod(b, {
    color: INK.white,
    band: INK.amphipodPale,
    eye: { size: 0.006, iris: INK.amphipodPale },
    deep: 0.17,
    bend: 0.4,
    claws: 1.7,
    antennae: 0.34,
    legs: 1.25,
    spikes: true,
  })
export const challengerAmphipod = (b: MeshBuilder) =>
  amphipod(b, {
    color: mix(INK.amphipodPale, INK.white, 0.4),
    band: INK.amphipod,
    eye: { size: 0.007, iris: INK.amphipod },
    deep: 0.21,
    bend: 0.55,
    antennae: 0.28,
  })

/** Rough shell with small thorns. */
function carapace(
  b: MeshBuilder,
  size: Vec3,
  center: Vec3,
  color: Vec3,
  dark: Vec3,
  thorns: number,
): void {
  b.surface(
    40,
    48,
    (u, v) => {
      const t = u * Math.PI
      const a = v * TAU
      const front = 1 - 0.22 * Math.max(Math.cos(a), 0)
      const lump = 1 + 0.05 * noise2(u * 14, Math.abs(v - 0.5) * 24)
      return [
        center[0] + Math.sin(t) * Math.cos(a) * size[0] * lump,
        center[1] + Math.cos(t) * size[1] * lump,
        center[2] + Math.sin(t) * Math.sin(a) * size[2] * front * lump,
      ]
    },
    {
      color: (u, v) =>
        mix(
          color,
          dark,
          0.6 * noise2(u * 9, Math.abs(v - 0.5) * 14) + 0.3 * smooth(0.55, 0.8, u),
        ),
      kind: KIND.shell,
      wet: 0.45,
    },
    true,
  )
  for (let i = 0; i < thorns; i += 1) {
    const t = Math.PI * 0.46 * Math.sqrt(hash(i * 3 + 1))
    const a = TAU * hash(i * 7 + 2)
    const n: Vec3 = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)]
    const p: Vec3 = [
      center[0] + n[0] * size[0],
      center[1] + n[1] * size[1],
      center[2] + n[2] * size[2] * 0.95,
    ]
    const l = 0.012 + 0.01 * hash(i)
    b.tube(
      [
        p,
        [p[0] + n[0] * l * 0.5, p[1] + n[1] * l * 0.5, p[2] + n[2] * l * 0.5],
        [p[0] + n[0] * l, p[1] + n[1] * l, p[2] + n[2] * l],
      ],
      (u) => 0.0055 * (1 - 0.9 * u),
      { color: mix(color, INK.crabPale, 0.4), kind: KIND.shell, wet: 0.4 },
      4,
      6,
    )
  }
}

export function spiderCrab(b: MeshBuilder): void {
  carapace(b, [0.12, 0.055, 0.1], [0, 0.02, 0], INK.crab, INK.gland, 70)
  const banded = (u: number) =>
    mix(INK.crab, INK.crabPale, smooth(0.75, 1, Math.sin(u * 20)) * 0.8)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i += 1) {
      const a = lerp(0.75, -0.85, i / 3)
      const d: Vec3 = [Math.sin(a), 0, s * Math.cos(a)]
      const l = 0.5 - 0.03 * Math.abs(i - 1.5)
      const at = (r: number, y: number): Vec3 => [d[0] * r * 1.1, y, d[2] * r]
      leg(
        b,
        [
          at(0.085, 0),
          at(0.13, 0.03),
          at(l * 0.55, 0.16 - 0.015 * i),
          at(l * 0.86, 0.02),
          at(l, -0.17),
        ],
        0.0135,
        {
          color: banded,
          kind: KIND.shell,
          wet: 0.45,
          phase: i * 1.5 + (s > 0 ? 0 : 2),
        },
        0.62,
      )
    }
    // The long claw arms.
    const skin: Skin = { color: banded, kind: KIND.shell, wet: 0.5, phase: s * 2 }
    leg(
      b,
      [
        [0.09, 0.005, s * 0.05],
        [0.17, 0.02, s * 0.12],
        [0.3, 0.09, s * 0.17],
        [0.42, -0.01, s * 0.12],
      ],
      0.013,
      skin,
      0.1,
    )
    for (const f of [-1, 1]) {
      b.tube(
        [
          [0.42, -0.01, s * 0.12],
          [0.46, -0.02 + f * 0.012, s * 0.1],
          [0.5, -0.032 + f * 0.003, s * 0.08],
        ],
        (u) => 0.0125 * (1 - 0.75 * u),
        { ...skin, sway: 0.9, color: INK.crabPale },
        14,
        8,
      )
    }
    b.tube(
      [
        [0.1, 0.03, s * 0.022],
        [0.135, 0.045, s * 0.032],
      ],
      () => 0.006,
      { color: INK.crab, kind: KIND.shell },
      6,
      8,
    )
    b.ball(
      [0.138, 0.047, s * 0.033],
      [0.0095, 0.0095, 0.0095],
      { color: INK.black, wet: 1 },
      10,
      12,
    )
    b.tube(
      [
        [0.115, 0.02, s * 0.008],
        [0.17, 0.03, s * 0.02],
        [0.21, 0.02, s * 0.03],
      ],
      (u) => 0.0035 * (1 - 0.6 * u),
      { color: INK.crabPale, kind: KIND.shell, sway: (u) => u, phase: s },
      14,
      5,
    )
  }
}

export function yetiCrab(b: MeshBuilder): void {
  carapace(b, [0.15, 0.05, 0.095], [-0.05, 0.02, 0], INK.yeti, INK.crabPale, 24)
  // The tail folds under the body.
  b.tube(
    [
      [-0.18, 0.02, 0],
      [-0.27, 0.015, 0],
      [-0.31, -0.03, 0],
      [-0.24, -0.06, 0],
    ],
    (u) => 0.062 * (1 - 0.35 * u) * (1 + 0.05 * Math.sin(u * 38)),
    { color: INK.yeti, kind: KIND.shell, wet: 0.45 },
    44,
    18,
    0.62,
  )
  /** Silky hair grows bacteria on it. */
  const hair = (
    from: Vec3,
    to: Vec3,
    count: number,
    length: number,
    seed: number,
    sway: number,
  ) => {
    for (let i = 0; i < count; i += 1) {
      const t = hash(seed + i * 1.3)
      const a = TAU * hash(seed + i * 2.7)
      const p = mix(from, to, t)
      const d: Vec3 = [
        0.35 * Math.cos(a) + 0.35,
        Math.sin(a) * 0.9 - 0.25,
        Math.cos(a) * 0.9,
      ]
      const l = length * (0.6 + 0.6 * hash(seed + i * 5.9))
      b.tube(
        [
          p,
          [p[0] + d[0] * l * 0.5, p[1] + d[1] * l * 0.5, p[2] + d[2] * l * 0.5],
          [p[0] + d[0] * l, p[1] + d[1] * l - 0.012, p[2] + d[2] * l],
        ],
        (u) => 0.0017 * (1 - 0.6 * u),
        {
          color: mix(INK.gossamer, INK.yeti, hash(i)),
          wet: 0.4,
          thin: 0.7,
          sway: (u) => sway + 0.6 * u,
          phase: seed + t * 3,
        },
        3,
        3,
      )
    }
  }
  for (const s of [-1, 1]) {
    const skin: Skin = { color: INK.yeti, kind: KIND.shell, wet: 0.45, phase: s * 1.4 }
    const arm: Vec3[] = [
      [0.07, 0.01, s * 0.05],
      [0.17, 0.03, s * 0.1],
      [0.29, 0.03, s * 0.13],
      [0.39, 0.01, s * 0.09],
    ]
    leg(b, arm, 0.028, skin, 0.1)
    for (const f of [-1, 1])
      b.tube(
        [
          [0.38, 0.01 + f * 0.004, s * 0.09],
          [0.45, 0.01 + f * 0.017, s * 0.066],
          [0.5, 0.008 + f * 0.004, s * 0.05],
        ],
        (u) => 0.02 * (1 - 0.75 * u),
        { ...skin, sway: 0.9 },
        14,
        9,
      )
    hair(arm[1], arm[2], 150, 0.09, 10 + s * 100, 0.4)
    hair(arm[2], arm[3], 170, 0.1, 300 + s * 100, 0.75)
    for (let i = 0; i < 3; i += 1) {
      const x = 0.03 - i * 0.07
      const joints: Vec3[] = [
        [x, 0, s * 0.08],
        [x + 0.01 - i * 0.02, 0.05, s * 0.17],
        [x + 0.02 - i * 0.04, 0, s * 0.27],
        [x + 0.03 - i * 0.05, -0.085, s * 0.31],
      ]
      leg(b, joints, 0.0175, { ...skin, phase: i * 1.7 + s }, 0.55)
      hair(joints[1], joints[2], 50, 0.045, 700 + i * 50 + s * 20, 0.5)
    }
    b.tube(
      [
        [0.1, 0.02, s * 0.02],
        [0.2, 0.05, s * 0.06],
        [0.28, 0.06, s * 0.18],
      ],
      (u) => 0.004 * (1 - 0.7 * u),
      { ...skin, sway: (u) => u },
      24,
      6,
    )
  }
}

export function kaireiShrimp(b: MeshBuilder): void {
  const line: Vec3[] = [
    [0.4, 0.06, 0],
    [0.25, 0.1, 0],
    [0.05, 0.11, 0],
    [-0.15, 0.08, 0],
    [-0.3, 0.0, 0],
    [-0.38, -0.09, 0],
  ]
  // Swollen gill chambers farm bacteria; there are no eyes on stalks.
  b.surface(
    44,
    40,
    (u, v) => {
      const a = v * TAU
      const p = spline(line, u * 0.42)
      const r = 0.095 * Math.sin(Math.PI * (0.004 + 0.816 * u)) ** 0.5
      return [p[0], p[1] - 0.01 + Math.sin(a) * r, Math.cos(a) * r * 0.86]
    },
    {
      color: (u, v) =>
        mix(
          INK.shrimp,
          INK.shrimpRed,
          0.45 * smooth(0.35, 0.05, u) + 0.35 * noise2(u * 9, Math.abs(v - 0.5) * 12),
        ),
      kind: KIND.shell,
      wet: 0.6,
    },
    true,
  )
  for (let i = 0; i < 7; i += 1) {
    b.surface(
      7,
      26,
      (u, v) => {
        const t = 0.4 + (i + u * 1.25) * 0.082
        const p = spline(line, Math.min(t, 0.99))
        const q = spline(line, Math.min(t + 0.02, 1))
        const k = Math.atan2(q[1] - p[1], p[0] - q[0])
        const a = lerp(-0.5, Math.PI + 0.5, v)
        const r = 0.068 * (1 - 0.085 * i) * (1 + 0.09 * u)
        return [
          p[0] + Math.sin(k) * Math.sin(a) * r,
          p[1] + Math.cos(k) * Math.sin(a) * r,
          Math.cos(a) * r * 0.8,
        ]
      },
      {
        color: (u) => mix(INK.shrimp, INK.shrimpRed, 0.6 * smooth(0.5, 1, u)),
        kind: KIND.shell,
        wet: 0.6,
      },
    )
  }
  for (const s of [-1, 1]) {
    const skin: Skin = {
      color: mix(INK.shrimp, INK.shrimpRed, 0.4),
      kind: KIND.shell,
      wet: 0.6,
      thin: 0.4,
    }
    // The light-sensing organ on its back sees the faint glow of hot vents.
    b.tube(
      [
        [0.31, 0.175, s * 0.012],
        [0.24, 0.19, s * 0.028],
        [0.16, 0.187, s * 0.034],
      ],
      (u) => 0.0125 * Math.sin(Math.PI * (0.15 + 0.7 * u)),
      { color: INK.anemone, wet: 0.95, glow: 0.12 },
      20,
      8,
    )
    for (let i = 0; i < 5; i += 1) {
      const x = 0.28 - i * 0.055
      leg(
        b,
        [
          [x, 0.02, s * 0.05],
          [x + 0.05, -0.04, s * 0.09],
          [x + 0.03, -0.12, s * 0.1],
          [x + 0.06, -0.17, s * 0.1],
        ],
        0.0085,
        { ...skin, phase: i * 1.2 + s },
        0.6,
      )
      const t = 0.46 + i * 0.09
      const p = spline(line, t)
      b.surface(
        6,
        6,
        (u, v) => [
          p[0] - 0.05 * u + (v - 0.5) * 0.026,
          p[1] - 0.05 - 0.06 * u,
          s * 0.03,
        ],
        { ...skin, flap: (u) => u, sway: (u) => u, phase: i },
      )
    }
    for (const [up, len] of [
      [0.02, 0.36],
      [0, 0.26],
    ] as const) {
      b.tube(
        [
          [0.39, 0.06 + up, s * 0.02],
          [0.45, 0.09 + up, s * 0.09],
          [0.38, 0.12 + up, s * 0.2],
          [0.42 - len, 0.13, s * 0.27],
        ],
        (u) => 0.0052 * (1 - 0.8 * u),
        { ...skin, sway: (u) => u, phase: s + up * 90 },
        36,
        6,
      )
    }
    for (const f of [0.3, 1])
      b.surface(
        12,
        6,
        (u, v) => [
          -0.38 - 0.13 * u,
          -0.09 - 0.09 * u + (v - 0.5) * 0.012,
          s *
            (0.01 +
              0.075 * u * f +
              (v - 0.5) * 0.045 * Math.sin(Math.PI * (0.2 + 0.75 * u))),
        ],
        skin,
      )
  }
}

export function seaSpider(b: MeshBuilder): void {
  const skin: Skin = { color: INK.spider, kind: KIND.shell, wet: 0.5 }
  // Almost no body: its stomach runs down inside the legs.
  b.tube(
    [
      [0.09, 0.05, 0],
      [0.04, 0.055, 0],
      [-0.04, 0.05, 0],
      [-0.09, 0.045, 0],
    ],
    (u) => 0.021 + 0.005 * Math.sin(u * 25),
    skin,
    34,
    14,
  )
  b.tube(
    [
      [0.09, 0.05, 0],
      [0.15, 0.035, 0],
      [0.22, 0.0, 0],
    ],
    (u) => 0.02 + 0.013 * Math.sin(Math.PI * u) - 0.006 * u,
    { ...skin, color: mix(INK.spider, INK.crabPale, 0.3) },
    24,
    14,
  )
  b.tube(
    [
      [0.06, 0.07, 0],
      [0.06, 0.1, 0],
    ],
    (u) => 0.0085 * (1 - 0.5 * u),
    skin,
    6,
    8,
  )
  for (const s of [-1, 1]) {
    b.ball(
      [0.062, 0.094, s * 0.0065],
      [0.0035, 0.0035, 0.0035],
      { color: INK.black, wet: 1 },
      6,
      8,
    )
    for (let i = 0; i < 4; i += 1) {
      const x = 0.06 - i * 0.042
      const a = lerp(0.85, -0.85, i / 3)
      const at = (r: number, y: number): Vec3 => [
        x + Math.sin(a) * r,
        y,
        s * (0.015 + Math.cos(a) * r),
      ]
      leg(
        b,
        [
          at(0, 0.05),
          at(0.06, 0.07),
          at(0.21, 0.19),
          at(0.36, 0.04),
          at(0.44, -0.12),
          at(0.47, -0.13),
        ],
        0.0125,
        {
          ...skin,
          color: (u) => mix(INK.spider, INK.gland, 0.35 * smooth(0.6, 1, u)),
          phase: i * 1.5 + (s > 0 ? 0 : 2.4),
        },
        0.6,
      )
    }
    leg(
      b,
      [
        [0.1, 0.045, s * 0.016],
        [0.14, 0.02, s * 0.05],
        [0.19, -0.02, s * 0.06],
        [0.21, -0.07, s * 0.05],
      ],
      0.0052,
      { ...skin, phase: s },
      0.5,
    )
  }
}
