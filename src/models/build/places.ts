import { KIND, hash, lerp, noise2, smooth, spline } from '../kit'
import type { MeshBuilder, Skin, Vec3 } from '../kit'
import { INK } from '../palette'

/**
 * Seabed, cliffs and vents. The rock shader reads these fields differently from the
 * animal shader: alpha fades an edge into open water and wet stores the shade of hollows.
 */

const layers = (x: number, y: number) =>
  noise2(x, y) * 0.55 +
  noise2(x * 2.3 + 11, y * 2.3 + 5) * 0.28 +
  noise2(x * 5.1 + 3, y * 5.1 + 29) * 0.17
const ridges = (x: number, y: number) => 1 - Math.abs(2 * layers(x, y) - 1)

/** A boulder: a ball pushed in and out by noise, flat where it sits in the mud. */
export function boulder(b: MeshBuilder, at: Vec3, size: Vec3, seed: number) {
  b.surface(
    16,
    22,
    (t, v) => {
      // Open underneath: from below the ground is not there to hide it.
      const u = t * 0.62
      const a = v * Math.PI * 2
      const x = Math.sin(u * Math.PI) * Math.cos(a)
      const y = Math.cos(u * Math.PI)
      const z = Math.sin(u * Math.PI) * Math.sin(a)
      const k =
        0.72 +
        0.5 * ridges(x * 1.3 + seed * 7, y * 1.3 + z * 0.9 + seed) +
        0.1 * noise2(x * 5 + z * 4 + seed, y * 6)
      return [at[0] + x * k * size[0], at[1] + y * k * size[1], at[2] + z * k * size[2]]
    },
    { color: [1, 1, 1], wet: (u) => 0.35 + 0.65 * smooth(1, 0.5, u) },
    true,
  )
}

type Row = readonly [number, number]

/** Side view of a ledge as [height, distance to the camera], from the back to below. */
const WALL: readonly Row[] = [
  [4.6, -8.6],
  [3, -7.9],
  [1.4, -7.2],
  [0.3, -6],
  [0.04, -4.2],
  [0, -2.4],
  [0, -0.6],
  [0, 0.6],
  [-0.05, 1.25],
  [-0.5, 1.6],
  [-1.2, 1.45],
  [-2, 0.6],
  [-3, -1.4],
  [-4.2, -4.6],
]
const PLAIN: readonly Row[] = [
  [0.5, -30],
  [0.35, -21],
  [0.2, -14],
  [0.08, -8.5],
  [0.02, -5],
  [0, -2.4],
  [0, -0.6],
  [0, 0.6],
  [-0.05, 1.25],
  [-0.35, 1.6],
  [-0.8, 1.5],
  [-1.3, 0.9],
  [-1.8, 0],
]

function ledge(b: MeshBuilder, rows: readonly Row[], half: number, rough: number) {
  b.surface(
    150,
    110,
    (u, v) => {
      const s = u * 2 - 1
      const x = half * Math.sign(s) * Math.abs(s) ** 1.3
      const [y, z] = spline(rows, v)
      // Level where the animal stands, rougher towards the back and the sides.
      const wild = Math.max(smooth(1.6, 4.5, Math.abs(x)), smooth(-1.4, -4, z))
      const wall = smooth(0.3, 1.6, y)
      const face = smooth(-0.02, -0.5, y)
      const down = v * 14
      const bump =
        (0.03 + 0.5 * wild * rough) * (layers(x * 0.55 + 50, z * 0.55 + 50) - 0.5) +
        0.05 * (noise2(x * 3 + 9, z * 3 + 60) - 0.5) * (0.3 + rough)
      // Bands of harder and softer stone stand out along a drop.
      const bands = 0.22 * (layers(x * 0.12, y * 2.6 + 20) - 0.5)
      const push =
        (wall * 2.4 + face * 1.25) * (ridges(x * 0.42 + 3, down * 0.42) - 0.55) +
        (wall + face) * bands
      const edge = 0.8 * (noise2(x * 0.5 + 70, 4) - 0.5) * smooth(-0.4, 1, z)
      return [
        x,
        y + bump * (1 - wall) * (1 - face),
        z + push + edge * (0.4 + 0.6 * wild),
      ]
    },
    {
      color: (u, v) => {
        const k = 0.72 + 0.55 * layers(u * 19 + 5, v * 11 + 5)
        return [k, k, k]
      },
      alpha: (u, v) => {
        const side = Math.abs(u * 2 - 1)
        return smooth(1, 0.72, side) * smooth(0, 0.16, v) * smooth(1, 0.86, v)
      },
      wet: (u, v) => 0.45 + 0.55 * smooth(0.25, 0.6, ridges(u * 11, v * 6)),
    },
  )
}

function scatter(b: MeshBuilder, count: number, size: number, seed: number) {
  for (let i = 0; i < count; i += 1) {
    const r = (n: number) => hash(seed + i * 9.7 + n)
    const back = r(1) < 0.75
    const x = (r(2) - 0.5) * (back ? 15 : 9)
    const z = back ? lerp(-2.2, -5.4, r(3)) : lerp(-0.6, 0.9, r(3))
    // Leave the middle free for the animal.
    if (!back && Math.abs(x) < 2.4) continue
    const s = size * (0.25 + r(4) ** 3) * (back ? 1 : 0.45)
    boulder(b, [x, s * 0.15, z], [s * (0.8 + r(5) * 0.6), s * 0.7, s], seed + i)
  }
}

export function rockLedge(b: MeshBuilder) {
  ledge(b, WALL, 14, 1)
  scatter(b, 26, 0.9, 3)
}

export function mudPlain(b: MeshBuilder) {
  ledge(b, PLAIN, 22, 0.35)
  scatter(b, 7, 0.4, 41)
  // Small heaps made by animals that live inside the mud.
  for (let i = 0; i < 16; i += 1) {
    const x = (hash(i + 80) - 0.5) * 15
    const z = lerp(0.7, -7, hash(i + 90))
    if (Math.abs(x) < 1.6 && z > -1.5) continue
    const s = 0.07 + 0.16 * hash(i + 99)
    b.surface(
      8,
      14,
      (u, v) => {
        const a = v * Math.PI * 2
        const r = u * s * 1.9
        return [x + Math.cos(a) * r, s * (1 - u * u) ** 1.4 - 0.02, z + Math.sin(a) * r]
      },
      { color: [1.05, 1.05, 1.05], wet: 0.95 },
      true,
    )
  }
}

/** A steep wall with nothing to stand on, for the side of a trench. */
export function cliff(b: MeshBuilder) {
  b.surface(
    110,
    110,
    (u, v) => {
      const x = lerp(-13, 13, u)
      const y = lerp(5.6, -5.6, v)
      const near = smooth(-2, 12, x) * 6.4
      const push = 2.6 * (ridges(x * 0.3 + 9, y * 0.34 + 7) - 0.5)
      const bands = 0.5 * (layers(x * 0.1 + 3, y * 1.7 + 33) - 0.5)
      return [x, y, -9.4 + near + push + bands]
    },
    {
      color: (u, v) => {
        const k = 0.65 + 0.6 * layers(u * 15 + 9, v * 9 + 3)
        return [k, k, k]
      },
      alpha: (u, v) =>
        smooth(0, 0.35, u) *
        smooth(1, 0.9, u) *
        smooth(0, 0.22, v) *
        smooth(1, 0.78, v),
      wet: (u, v) => 0.4 + 0.6 * smooth(0.2, 0.6, ridges(u * 7.8 + 9, v * 3.8 + 7)),
    },
  )
}

/** Tall mineral pipes built by hot water. One unit high, standing on the floor. */
export function chimney(b: MeshBuilder) {
  const pipes: readonly (readonly [number, number, number, number, number])[] = [
    [0, 0, 1, 0.1, 1],
    [0.13, 0.05, 0.72, 0.075, 2],
    [-0.13, 0.04, 0.56, 0.07, 3],
    [0.04, -0.13, 0.8, 0.07, 4],
    [-0.21, -0.06, 0.34, 0.06, 5],
    [0.24, -0.04, 0.42, 0.055, 6],
  ]
  for (const [x, z, tall, wide, seed] of pipes) {
    b.surface(
      46,
      26,
      (u, v) => {
        const a = v * Math.PI * 2
        const y = u * tall
        const flare = 1 + 1.3 * smooth(0.35, 0, u) + 0.5 * smooth(0.86, 0.97, u)
        const lump =
          0.55 +
          0.75 * ridges(Math.cos(a) * 1.4 + seed * 5, u * 7 + Math.sin(a) * 1.4) +
          0.2 * noise2(Math.cos(a) * 5 + seed, u * 22 + Math.sin(a) * 4)
        const top = u > 0.985 ? 0.35 : 1
        const r = wide * flare * lump * top
        const lean = 0.06 * Math.sin(seed * 2 + u * 2)
        return [x + lean + Math.cos(a) * r, y, z + Math.sin(a) * r]
      },
      {
        // Sulphide is black, rust is orange and bacteria grow white where it is warm.
        color: (u, v) => {
          const n = layers(u * 9 + seed * 3, v * 5)
          const white = smooth(0.55, 0.72, n) * smooth(0.95, 0.6, u)
          const rust = smooth(0.45, 0.28, n) * 0.8
          return [
            0.55 + 2.6 * white + 1.5 * rust,
            0.52 + 2.5 * white + 0.55 * rust,
            0.5 + 2.2 * white + 0.12 * rust,
          ]
        },
        wet: (u, v) =>
          0.4 +
          0.6 * smooth(0.3, 0.7, ridges(Math.cos(v * 6.28) * 1.4 + seed * 5, u * 7)),
      },
      true,
    )
  }
}

/** Giant kelp from the rock to the light: stalks with blades that stream one way. */
export function kelp(b: MeshBuilder) {
  for (let i = 0; i < 13; i += 1) {
    // Stalks grow in bunches from one holdfast.
    const group = Math.floor(i / 3)
    const x = (group / 4 - 0.5) * 1.5 + (hash(i + 2) - 0.5) * 0.16
    const z = -0.38 * hash(group * 3 + 7) + (hash(i + 31) - 0.5) * 0.1
    const phase = i * 1.7
    const at = (h: number): Vec3 => [
      x + 0.03 * Math.sin(h * 5 + i * 2) + 0.12 * h * h * (0.4 + hash(i)),
      h - 0.5,
      z + 0.025 * Math.cos(h * 7 + i),
    ]
    const loose = (h: number) => 0.15 + h
    b.tube(
      Array.from({ length: 14 }, (_, k) => at(k / 13)),
      () => 0.0022,
      { color: INK.kelpStalk, wet: 0.7, sway: (u) => loose(u), phase },
      60,
      5,
    )
    const count = 74
    for (let k = 0; k < count; k += 1) {
      const h = 0.03 + (0.96 * (k + 0.8 * hash(k + i * 9))) / count
      const [px, py, pz] = at(Math.min(h, 1))
      const long = 0.055 + 0.075 * hash(k + i * 50) + 0.03 * h
      const wide = 0.0042 + 0.0045 * hash(k * 3 + i)
      const shadeOf = 0.55 + 0.75 * hash(k * 7 + i)
      const skin: Skin = {
        color: (u, v) => {
          const t = shadeOf * (0.65 + 0.6 * noise2(u * 9 + k, v * 3 + i))
          return [INK.kelp[0] * t, INK.kelp[1] * t, INK.kelp[2] * t]
        },
        thin: 0.7,
        wet: 0.7,
        sway: (u) => loose(h) + u * 0.6,
        phase,
      }
      // The current pulls every blade the same way, but no two hang alike.
      const turn = (hash(k + i * 17) - 0.5) * 2.6 + (hash(k * 5) < 0.2 ? Math.PI : 0)
      const droop = 0.25 + 1.1 * hash(k + 5)
      const roll = (hash(k * 11 + i) - 0.5) * 2.4
      b.at([px, py, pz], [roll, turn, 0.4 - droop], 1, () => {
        b.ball([0.006, 0, 0], [0.006, 0.0032, 0.0032], { ...skin, thin: 0.3 }, 4, 6)
        b.surface(
          12,
          3,
          (u, v) => {
            const w = wide * Math.sin(Math.PI * Math.min(u * 0.94 + 0.05, 1)) ** 0.55
            const side = v * 2 - 1
            return [
              0.011 + u * long,
              0.12 * Math.sin(u * 2.6) * long - 0.45 * u * u * long + side * w,
              (0.0028 * Math.sin(u * 30 + k) * side + 0.012 * Math.sin(u * 5 + k)) *
                Math.min(u * 4, 1),
            ]
          },
          { ...skin, kind: KIND.wrinkled },
        )
      })
    }
  }
}
