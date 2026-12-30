import { KIND, hash, lerp, mix, smooth } from '../kit'
import type { MeshBuilder, Skin, Vec3 } from '../kit'
import { INK } from '../palette'

type Profile = (u: number) => readonly [number, number]
const TAU = Math.PI * 2

interface Cloak {
  arms: number
  /** Distance along the body axis and from it, for u from the root to the arm tip. */
  profile: Profile
  /** How far the web reaches along the arms, halfway between two arms. */
  web: number
  outer: Vec3
  inner: Vec3
  thickness: number
  /** Turns the arm crown so the two filaments or eyes fall between arms. */
  offset?: number
  sway?: number
  glowTips?: number
  suckers?: number
  cirri?: number
  curl?: number
  kind?: number
  thin?: number
}

/**
 * The arm crown shared by octopuses and the vampire squid: arms joined by a web, a
 * dark mouth side with suckers and finger-like cirri, and tips that can glow.
 */
export function cloak(b: MeshBuilder, c: Cloak): void {
  const offset = c.offset ?? 0
  const sway = c.sway ?? 0.5
  const bend = c.curl ?? 0.18
  // Each arm bends its own way, and the web follows the two arms beside it.
  const turn = (v: number) => {
    const arm = v * c.arms
    const i = Math.floor(arm)
    return lerp(
      Math.sin((i % c.arms) * 2.4),
      Math.sin(((i + 1) % c.arms) * 2.4),
      smooth(0, 1, arm - i),
    )
  }
  const place = (u: number, a: number, lift = 0): Vec3 => {
    const [x, r] = c.profile(u)
    const [x1, r1] = c.profile(Math.min(u + 0.01, 1))
    const [x0, r0] = c.profile(Math.max(u - 0.01, 0))
    const l = Math.hypot(x1 - x0, r1 - r0) || 1
    // Outward side of the cloak, so parts sit on the skin in every pose.
    const nx = (r1 - r0) / l
    const nr = -(x1 - x0) / l
    const wobble = 1 + 0.06 * Math.sin(a * 3 + u * 5)
    const radius = (r + nr * lift) * wobble
    return [x + nx * lift, Math.cos(a) * radius, Math.sin(a) * radius]
  }
  const edge = (v: number) => {
    // Full length at an arm, a shallow curve between arms.
    const between = Math.sin(v * c.arms * Math.PI) ** 2
    return lerp(0.94, c.web, between ** 0.55)
  }

  for (const [side, color] of [
    [1, c.outer],
    [-1, c.inner],
  ] as const) {
    b.surface(
      34,
      c.arms * 12,
      (u, v) => {
        const along = u * edge(v)
        return place(
          along,
          offset + v * TAU + bend * along * along * turn(v),
          side * 0.004,
        )
      },
      {
        color: (u, v) =>
          mix(
            color,
            mix(color, c.inner, 0.6),
            smooth(0.4, 1, u) * (side > 0 ? 1 : 0),
          ).map(
            (k) => k * (0.8 + 0.4 * hash(Math.floor(v * 90) + Math.floor(u * 30) * 7)),
          ) as unknown as Vec3,
        kind: c.kind ?? KIND.wrinkled,
        wet: side > 0 ? 0.3 : 0.5,
        thin: (u) => (c.thin ?? 0.45) * smooth(0.1, 0.8, u),
        sway: (u) => sway * u * u,
        phase: (u, v) => v * TAU * 2 + u * 2.4,
      },
      true,
    )
  }

  for (let arm = 0; arm < c.arms; arm += 1) {
    const a = offset + (arm / c.arms) * TAU
    const phase = (arm / c.arms) * TAU * 2
    const path: Vec3[] = []
    for (let i = 0; i <= 9; i += 1) {
      const u = i / 9
      path.push(place(u, a + bend * u * u * Math.sin(arm * 2.4), 0.002))
    }
    const skin: Skin = {
      color: (u) => mix(c.outer, c.inner, u * 0.5),
      kind: c.kind ?? KIND.wrinkled,
      wet: 0.6,
      sway: (u) => sway * u * u,
      phase: (u) => phase + u * 2.4,
      glow: (u) => (c.glowTips ?? 0) * smooth(0.84, 0.95, u),
      order: (u) => u * 0.4,
    }
    b.tube(path, (u) => c.thickness * (1 - u) ** 0.75 + 0.0035, skin, 30, 8)

    const bumps = Math.max(c.suckers ?? 0, c.cirri ?? 0)
    for (let i = 0; i < bumps; i += 1) {
      const u = lerp(0.12, 0.9, i / bumps)
      const small = 1 - 0.75 * u
      const loose: Partial<Skin> = {
        sway: sway * u * u,
        phase: phase + u * 2.4,
      }
      if (c.suckers && i < c.suckers) {
        const p = place(
          u,
          a + bend * u * u * Math.sin(arm * 2.4),
          -0.004 - c.thickness * 0.75 * small,
        )
        b.ball(
          p,
          [0.0075 * small, 0.0075 * small, 0.0075 * small],
          {
            ...loose,
            color: mix(c.inner, INK.pale, 0.35),
            wet: 0.8,
          },
          4,
          6,
        )
      }
      if (c.cirri && i < c.cirri) {
        for (const s of [-1, 1]) {
          const w = (0.012 + 0.02 * u) * s
          const root = place(u, a + bend * u * u * Math.sin(arm * 2.4) + w * 3, -0.003)
          const tip = place(
            u + 0.02,
            a + bend * u * u * Math.sin(arm * 2.4) + w * 6,
            -0.003 - 0.034 * small,
          )
          b.tube(
            [root, mix(root, tip, 0.5), tip],
            (k) => 0.0032 * (1 - 0.8 * k),
            {
              ...loose,
              color: mix(c.inner, INK.pale, 0.22),
              wet: 0.7,
              thin: 0.5,
            },
            3,
            4,
          )
        }
      }
    }
  }
}

export function vampireSquid(b: MeshBuilder, pose: number): void {
  const skin = INK.vampire
  const dark = INK.vampireDark

  // Mantle and head: soft, a little sagging, with a neck fold behind the eyes.
  b.body(
    [
      [0.5, 0.004, -0.004, 0.004],
      [0.478, 0.072, -0.072, 0.08],
      [0.4, 0.135, -0.14, 0.15],
      [0.29, 0.158, -0.168, 0.172],
      [0.18, 0.146, -0.158, 0.158],
      [0.125, 0.122, -0.132, 0.132],
      [0.07, 0.128, -0.134, 0.146],
      [0.01, 0.12, -0.124, 0.132],
      [-0.03, 0.09, -0.09, 0.098],
    ],
    {
      color: (u, up) =>
        mix(skin, dark, 0.35 * smooth(0.2, -0.9, up) + 0.3 * smooth(0.55, 0.9, u)),
      kind: KIND.wrinkled,
      wet: 0.5,
      pulse: (u) => 0.9 * smooth(0, 0.1, u) * smooth(0.62, 0.3, u),
      // Scattered light organs, too small to see until they flash.
      glow: (u, up) =>
        hash(Math.floor(u * 70) * 13 + Math.floor(up * 40)) > 0.975 ? 0.5 : 0,
      order: (u) => u,
    },
    {
      nu: 90,
      nv: 52,
      relief: (u, up, side) =>
        0.014 * Math.sin(up * 7 + u * 21) * smooth(0, 0.2, u) +
        0.02 * smooth(0.56, 0.6, u) * smooth(0.66, 0.61, u) * Math.abs(side),
    },
  )

  for (const s of [-1, 1]) {
    // Ear-like fins do the slow swimming.
    b.fin(
      [0.43, 0.075, s * 0.12],
      [0.3, 0.095, s * 0.138],
      [lerp(0.5, 0.46, pose), 0.15, s * lerp(0.3, 0.2, pose)],
      [lerp(0.31, 0.2, pose), 0.17, s * lerp(0.33, 0.2, pose)],
      {
        color: (_, v) => mix(skin, dark, 0.2 + 0.5 * v),
        kind: KIND.wrinkled,
        wet: 0.6,
        thin: (_, v) => 0.35 + 0.5 * v,
        flap: (_, v) => v ** 1.3,
        phase: (u) => u * 1.1,
      },
      { nu: 18, nv: 14, notch: -0.28, bulge: 0.05 },
    )
    // The light organ behind each fin, with its own lid.
    b.ball(
      [0.285, 0.112, s * 0.128],
      [0.016, 0.011, 0.016],
      {
        color: INK.lens,
        wet: 1,
        glow: 0.8,
        order: 0.1,
      },
      8,
      12,
    )
    // Socket rim, then the eye itself.
    b.at([0.072, 0.028, s * 0.128], [s * 0.18, 0, 0], 1, () =>
      b.tube(
        Array.from({ length: 13 }, (_, i): Vec3 => {
          const a = (i / 12) * TAU
          return [Math.cos(a) * 0.056, Math.sin(a) * 0.056, 0]
        }),
        () => 0.013,
        { color: mix(skin, dark, 0.35), kind: KIND.wrinkled, wet: 0.7 },
        28,
        8,
      ),
    )
    b.eye([0.072, 0.028, s * 0.112], 0.058, [0.12, 0.12, s], INK.vampireEye, {
      pupil: 0.6,
    })
  }

  // Funnel under the head: the jet for a fast escape.
  b.tube(
    [
      [0.13, -0.115, 0],
      [0.06, -0.158, 0],
      [-0.01, -0.162, 0],
    ],
    (u) => lerp(0.04, 0.026, u),
    { color: mix(skin, dark, 0.3), kind: KIND.wrinkled, wet: 0.7, thin: 0.3 },
    12,
    14,
  )

  const relaxed: Profile = (u) => [
    0.02 - 0.56 * u ** 0.95,
    0.115 + 0.19 * Math.sin(u * 1.9) + 0.02 * u * u,
  ]
  // The pineapple pose: the whole cloak turns inside out over the body.
  const inverted: Profile = (u) => [
    0.02 - 0.1 * Math.sin(Math.min(u * 4, Math.PI)) + 0.6 * smooth(0.06, 1, u),
    0.115 + 0.175 * Math.sin(Math.min(u * 1.75, 1.85)) - 0.2 * smooth(0.72, 1, u),
  ]
  const profile: Profile = (u) => {
    const [x0, r0] = relaxed(u)
    const [x1, r1] = inverted(u)
    return [lerp(x0, x1, pose), lerp(r0, r1, pose)]
  }
  cloak(b, {
    arms: 8,
    profile,
    web: 0.74,
    outer: skin,
    inner: INK.vampireInner,
    thickness: 0.02,
    offset: TAU / 16,
    sway: lerp(0.6, 0.15, pose),
    glowTips: 1,
    suckers: 9,
    cirri: 15,
  })

  // Two sticky threads that collect falling food.
  for (const s of [-1, 1]) {
    const path: Vec3[] = [
      [0.0, 0.1, s * 0.05],
      [-0.2, 0.2, s * 0.14],
      [-0.4, 0.27, s * 0.3],
      [-0.6, 0.2, s * 0.36],
      [-0.78, 0.1, s * 0.3],
    ]
    b.tube(
      path.map((p): Vec3 => mix(p, [0.02 + 0.04 * p[0], 0.1, s * 0.05], pose)),
      (u) => 0.0026 * (1 - 0.5 * u),
      {
        color: INK.filament,
        wet: 0.9,
        thin: 0.7,
        sway: (u) => 0.9 * u,
        phase: (u) => u * 4 + s,
      },
      60,
      5,
    )
  }
}
