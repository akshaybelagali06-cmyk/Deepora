import { hash, lerp, noise2, smooth, spline } from '../kit'
import type { MeshBuilder, Skin, Vec3 } from '../kit'

/**
 * Wrecks and diving machines, drawn with the rock shader. Every vessel is one unit long
 * with its bow at +x, and rests on y = 0 so mud can swallow the keel.
 */

const TAU = Math.PI * 2
const tone = (k: number): Vec3 => [k, k, k]

function box(b: MeshBuilder, at: Vec3, size: Vec3, skin: Skin) {
  const [x, y, z] = size.map((s) => s / 2)
  const face = (point: (u: number, v: number) => Vec3) =>
    b.surface(4, 4, (u, v) => point(u * 2 - 1, v * 2 - 1), skin)
  b.at(at, [0, 0, 0], 1, () => {
    for (const s of [-1, 1]) {
      face((u, v) => [u * x, v * y, z * s])
      face((u, v) => [x * s, v * y, u * z])
      face((u, v) => [u * x, y * s, v * z])
    }
  })
}

const post = (b: MeshBuilder, from: Vec3, to: Vec3, radius: number, skin: Skin) =>
  b.tube([from, to], () => radius, skin, 6, 7)

interface Hull {
  /** Half width along the ship, bow first. */
  beam: readonly number[]
  /** Height of the deck edge along the ship, bow first. */
  sheer: readonly number[]
  /** How much narrower the bottom is than the deck. */
  taper: number
  /** The end that broke off. */
  torn?: boolean
  skin: Skin
}

const across = ({ beam }: Hull, u: number) =>
  Math.max(
    spline(
      beam.map((w) => [w]),
      u,
    )[0],
    0.0004,
  )
const top = ({ sheer }: Hull, u: number) =>
  spline(
    sheer.map((h) => [h]),
    u,
  )[0]

function rip(hull: Hull, u: number, v: number): number {
  return hull.torn ? 0.07 * smooth(0.86, 1, u) * (noise2(v * 9, 3) - 0.7) : 0
}

function hullOf(b: MeshBuilder, hull: Hull) {
  for (const s of [-1, 1]) {
    b.surface(
      120,
      36,
      (u, v) => {
        const h = top(hull, u)
        const w = across(hull, u) * lerp(1, hull.taper, v ** 1.7)
        // Dents where the ship hit the bottom.
        const dent = 0.004 * (noise2(u * 26, v * 6 + s * 4) - 0.5)
        return [0.5 - u + rip(hull, u, v), h * (1 - v * 1.12), s * (w + dent)]
      },
      hull.skin,
    )
  }
  // The deck sits a little below the edge, so a low wall runs around it.
  b.surface(
    110,
    16,
    (u, v) => {
      const s = v * 2 - 1
      const sag = 0.004 * (noise2(u * 14, v * 5) - 0.5)
      return [
        0.5 - u + rip(hull, u, 0),
        top(hull, u) - 0.007 + 0.004 * (1 - s * s) + sag,
        s * across(hull, u),
      ]
    },
    { ...hull.skin, wet: 0.9 },
  )
}

/** Posts and wires around the deck, bent and missing in places. */
function rails(b: MeshBuilder, hull: Hull, from: number, to: number, skin: Skin) {
  const count = Math.round((to - from) * 90)
  for (const s of [-1, 1]) {
    const line = (h: number) =>
      Array.from({ length: 24 }, (_, k): Vec3 => {
        const u = lerp(from, to, k / 23)
        return [
          0.5 - u,
          top(hull, u) + h + 0.0015 * (noise2(u * 60, s) - 0.5),
          s * across(hull, u) * 0.98,
        ]
      })
    b.tube(line(0.0095), () => 0.00055, skin, 60, 5)
    b.tube(line(0.0055), () => 0.0004, skin, 60, 5)
    for (let i = 0; i <= count; i += 1) {
      if (hash(i * 3 + s) < 0.12) continue
      const u = lerp(from, to, i / count)
      const z = s * across(hull, u) * 0.98
      const y = top(hull, u)
      post(
        b,
        [0.5 - u, y - 0.002, z],
        [0.5 - u + 0.002 * (hash(i) - 0.5), y + 0.0098, z],
        0.0006,
        skin,
      )
    }
  }
}

/** Rust that hangs from iron like icicles, grown by bacteria. */
function rusticles(b: MeshBuilder, hull: Hull, count: number, skin: Skin) {
  for (let i = 0; i < count; i += 1) {
    const s = hash(i + 0.3) < 0.5 ? -1 : 1
    const u = 0.01 + 0.9 * hash(i + 11)
    const v = 0.02 + 0.5 * hash(i + 23) ** 2
    const h = top(hull, u)
    const z = s * (across(hull, u) * lerp(1, hull.taper, v ** 1.7) + 0.0008)
    const y = h * (1 - v * 1.12)
    const long = 0.006 + 0.026 * hash(i + 37) ** 2
    const r = 0.0007 + 0.0014 * hash(i + 41)
    b.tube(
      [
        [0.5 - u, y, z],
        [0.5 - u + 0.001, y - long * 0.5, z + s * 0.001],
        [0.5 - u, y - long, z],
      ],
      (t) => r * (1 - 0.8 * t),
      skin,
      5,
      5,
    )
  }
}

/** Rust runs down the plates in streaks, and the plate seams stay visible. */
function plates(dark: number, warm: number): Skin['color'] {
  return (u, v) => {
    const streak = noise2(u * 90, v * 2.2)
    const patch = noise2(u * 9 + 20, v * 4 + 8)
    const seam = Math.abs(((v * 7) % 1) - 0.5) > 0.44 ? 0.72 : 1
    const k = (dark + 0.75 * streak * patch) * seam
    return [k * (1 + warm * patch), k, k * (1 - 0.35 * warm * patch)]
  }
}

function portholes(b: MeshBuilder, hull: Hull, v: number, from: number, to: number) {
  const count = Math.round((to - from) * 70)
  for (let i = 0; i < count; i += 1) {
    if (hash(i + v * 100) < 0.18) continue
    const u = lerp(from, to, i / count)
    const y = top(hull, u) * (1 - v * 1.12)
    const w = across(hull, u) * lerp(1, hull.taper, v ** 1.7)
    for (const s of [-1, 1]) {
      b.ball([0.5 - u, y, s * w], [0.0021, 0.0021, 0.0011], { color: tone(0.05) }, 6, 9)
    }
  }
}

/** The front half of a great liner, standing upright in the mud. */
export function linerBow(b: MeshBuilder) {
  const hull: Hull = {
    beam: [0.001, 0.036, 0.062, 0.08, 0.09, 0.095, 0.097, 0.098, 0.098],
    sheer: [0.137, 0.131, 0.126, 0.122, 0.119, 0.116, 0.112, 0.106, 0.09],
    taper: 0.82,
    torn: true,
    skin: { color: plates(0.5, 0.5), wet: 0.9 },
  }
  const iron: Skin = { color: [1.05, 0.72, 0.5], wet: 0.9 }
  hullOf(b, hull)
  rails(b, hull, 0.003, 0.4, iron)
  rusticles(b, hull, 420, { color: [1.35, 0.72, 0.36], wet: 0.8 })
  portholes(b, hull, 0.22, 0.12, 0.85)
  portholes(b, hull, 0.42, 0.2, 0.85)
  // Hatches, winches and the bases of the cargo cranes.
  for (const [x, w] of [
    [0.24, 0.05],
    [0.13, 0.06],
    [0.05, 0.045],
  ]) {
    const u = 0.5 - x
    box(b, [x, top(hull, u) + 0.001, 0], [0.035, 0.012, w], iron)
    for (const z of [-0.045, 0.045]) {
      post(
        b,
        [x - 0.03, top(hull, u), z],
        [x - 0.03, top(hull, u) + 0.018, z],
        0.004,
        iron,
      )
    }
  }
  for (const [x, z] of [
    [0.4, 0.013],
    [0.4, -0.013],
    [0.36, 0.022],
    [0.36, -0.022],
  ]) {
    b.ball([x, top(hull, 0.5 - x) + 0.002, z], [0.004, 0.006, 0.004], iron, 8, 10)
  }
  // Anchor chains run from the winches to the bow.
  for (const s of [-1, 1]) {
    b.tube(
      Array.from({ length: 10 }, (_, k): Vec3 => {
        const x = lerp(0.355, 0.455, k / 9)
        return [x, top(hull, 0.5 - x), s * lerp(0.02, 0.012, k / 9)]
      }),
      (t) => 0.0016 * (1 + 0.4 * Math.sin(t * 260)),
      iron,
      70,
      5,
    )
    b.ball([0.45, 0.095, s * 0.034], [0.009, 0.011, 0.004], iron, 8, 10)
  }
  // The foremast fell back across the bridge.
  b.tube(
    [
      [0.17, 0.122, 0.004],
      [0, 0.15, 0.012],
      [-0.2, 0.185, 0.02],
    ],
    (t) => 0.0055 * (1 - 0.5 * t),
    iron,
    30,
    9,
  )
  // Decks of the superstructure, open to the sea.
  for (const [level, x, long] of [
    [0, -0.26, 0.36],
    [1, -0.28, 0.32],
    [2, -0.295, 0.28],
  ]) {
    const y = 0.108 + level * 0.021
    box(b, [x, y + 0.019, 0], [long, 0.002, 0.17 - level * 0.012], iron)
    box(b, [x - 0.01, y + 0.009, 0], [long - 0.04, 0.018, 0.12], {
      color: tone(0.4),
      wet: 0.5,
    })
    for (let i = 0; i < 18; i += 1) {
      for (const s of [-1, 1]) {
        const px = x + long * (i / 17 - 0.5) * 0.98
        const z = s * (0.083 - level * 0.006)
        post(b, [px, y, z], [px, y + 0.019, z], 0.0011, iron)
      }
    }
  }
}

/** A wooden polar ship, upright, with her masts down across the deck. */
export function sailingShip(b: MeshBuilder) {
  const planks: Skin = {
    color: (u, v) => {
      const seam = Math.abs(((v * 15) % 1) - 0.5) > 0.4 ? 0.45 : 1
      const k = (0.62 + 0.5 * noise2(u * 40, v * 30)) * seam
      return [k, k * 0.93, k * 0.84]
    },
    wet: 0.9,
  }
  const hull: Hull = {
    beam: [0.002, 0.045, 0.071, 0.083, 0.087, 0.087, 0.084, 0.074, 0.05],
    sheer: [0.168, 0.152, 0.141, 0.134, 0.13, 0.13, 0.134, 0.143, 0.156],
    taper: 0.7,
    skin: planks,
  }
  const spar: Skin = { color: [0.95, 0.84, 0.7], wet: 0.9 }
  hullOf(b, hull)
  // The rounded stern.
  b.surface(
    16,
    24,
    (u, v) => {
      const a = (v - 0.5) * Math.PI
      const drop = u * 1.05
      return [
        -0.5 - 0.035 * Math.cos(a) * (1 - 0.75 * drop),
        0.156 * (1 - drop),
        0.05 * Math.sin(a) * (1 - 0.3 * drop),
      ]
    },
    planks,
  )
  rails(b, hull, 0.01, 0.98, spar)
  b.tube(
    [
      [0.47, 0.165, 0],
      [0.55, 0.186, 0],
      [0.63, 0.205, 0],
    ],
    (t) => 0.006 * (1 - 0.6 * t),
    spar,
    16,
    8,
  )
  const masts: readonly (readonly [Vec3, Vec3])[] = [
    [
      [0.23, 0.14, 0.01],
      [-0.12, 0.158, 0.1],
    ],
    [
      [-0.02, 0.135, -0.02],
      [-0.36, 0.16, -0.05],
    ],
    [
      [-0.27, 0.14, 0.02],
      [-0.1, 0.02, 0.17],
    ],
  ]
  for (const [from, to] of masts) {
    b.tube([from, to], (t) => 0.0068 * (1 - 0.55 * t), spar, 20, 9)
    for (const t of [0.45, 0.7]) {
      const [x, y, z] = from.map((c, k) => lerp(c, to[k], t))
      b.tube(
        [
          [x - 0.02, y + 0.004, z - 0.07],
          [x + 0.02, y + 0.006, z + 0.07],
        ],
        () => 0.0028,
        spar,
        10,
        6,
      )
    }
  }
  for (const [x, long, wide] of [
    [0.33, 0.07, 0.05],
    [-0.13, 0.1, 0.06],
    [-0.4, 0.09, 0.055],
  ]) {
    box(b, [x, top(hull, 0.5 - x) + 0.005, 0], [long, 0.022, wide], planks)
  }
  // Rigging still lies over the side.
  for (let i = 0; i < 26; i += 1) {
    const s = i % 2 ? 1 : -1
    const x = lerp(0.36, -0.42, hash(i + 4))
    const y = top(hull, 0.5 - x)
    const z = s * across(hull, 0.5 - x)
    b.tube(
      [
        [x + 0.05 * (hash(i) - 0.5), y + 0.01, z * 0.5],
        [x, y + 0.004, z * 1.02],
        [x + 0.02 * (hash(i + 9) - 0.5), y * (0.75 - 0.5 * hash(i + 2)), z * 1.03],
      ],
      () => 0.0009,
      spar,
      12,
      4,
    )
  }
  // The steering wheel still stands at the stern.
  const wheel = Array.from({ length: 17 }, (_, k): Vec3 => [
    -0.46,
    0.177 + 0.0125 * Math.sin((k / 16) * TAU),
    0.0125 * Math.cos((k / 16) * TAU),
  ])
  b.tube(wheel, () => 0.0013, spar, 40, 6)
  for (let k = 0; k < 4; k += 1) {
    const a = (k / 4) * Math.PI
    const dy = 0.017 * Math.sin(a)
    const dz = 0.017 * Math.cos(a)
    post(b, [-0.46, 0.177 - dy, -dz], [-0.46, 0.177 + dy, dz], 0.0009, spar)
  }
  post(b, [-0.463, 0.15, 0], [-0.463, 0.177, 0], 0.004, spar)
}

/** A gun house with its barrels. */
function gunHouse(b: MeshBuilder, at: Vec3, size: number, turn: number, skin: Skin) {
  b.at(at, [0, turn, 0], size, () => {
    b.surface(
      8,
      14,
      (u, v) => {
        const a = v * TAU
        const k = u < 0.75 ? 1 - 0.25 * u : 0.8 * (1 - (u - 0.75) / 0.25)
        const square = (x: number) => Math.sign(x) * Math.abs(x) ** 0.45
        return [
          square(Math.cos(a)) * k,
          Math.min(u, 0.75) * 0.95,
          square(Math.sin(a)) * 0.85 * k,
        ]
      },
      skin,
      true,
    )
    for (const z of [-0.32, 0.32]) {
      b.tube(
        [
          [0.7, 0.42, z],
          [3.1, 0.62, z],
        ],
        (t) => 0.12 - 0.05 * t,
        skin,
        12,
        9,
      )
    }
  })
}

/** A battleship upright on the bottom. Her heavy turrets fell out as she sank. */
export function battleship(b: MeshBuilder) {
  const steel: Skin = { color: plates(0.45, 0.25), wet: 0.9 }
  const hull: Hull = {
    beam: [0.001, 0.028, 0.049, 0.063, 0.07, 0.072, 0.072, 0.07, 0.064, 0.052],
    sheer: [0.076, 0.066, 0.06, 0.056, 0.054, 0.053, 0.053, 0.053, 0.053, 0.054],
    taper: 0.92,
    torn: true,
    skin: steel,
  }
  const iron: Skin = { color: [0.8, 0.72, 0.62], wet: 0.9 }
  hullOf(b, hull)
  rails(b, hull, 0.003, 0.35, iron)
  rusticles(b, hull, 160, { color: [1.2, 0.72, 0.42], wet: 0.8 })
  // Empty rings where the four big turrets sat.
  for (const x of [0.25, 0.165, -0.24, -0.33]) {
    const y = top(hull, 0.5 - x)
    const tall = Math.abs(x - 0.165) < 0.01 || Math.abs(x + 0.24) < 0.01 ? 0.03 : 0.012
    b.surface(
      12,
      36,
      (u, v) => {
        const a = v * TAU
        const [r, h] = spline(
          [
            [0.037, -0.01],
            [0.037, tall],
            [0.035, tall + 0.001],
            [0.033, tall],
            [0.032, tall - 0.028],
            [0.001, tall - 0.028],
          ],
          u,
        )
        return [x + Math.cos(a) * r, y + h, Math.sin(a) * r]
      },
      { color: (u) => tone(u > 0.6 ? 0.12 : 0.95), wet: (u) => (u > 0.6 ? 0.2 : 0.9) },
      true,
    )
  }
  for (const [x, y, long, high, wide] of [
    [-0.03, 0.058, 0.3, 0.018, 0.09],
    [0.06, 0.077, 0.075, 0.03, 0.055],
    [0.075, 0.103, 0.036, 0.024, 0.035],
    [-0.12, 0.076, 0.07, 0.02, 0.055],
  ]) {
    box(b, [x, y, 0], [long, high, wide], steel)
  }
  for (const [x, turn] of [
    [0.08, 0.3],
    [-0.02, 1.2],
    [-0.12, 2.3],
  ]) {
    for (const s of [-1, 1]) {
      gunHouse(b, [x, 0.054, s * 0.056], 0.0085, -s * turn, iron)
    }
  }
}

/** The slim front half of a small warship. */
export function destroyerBow(b: MeshBuilder) {
  const steel: Skin = { color: plates(0.6, 0.35), wet: 0.9 }
  const hull: Hull = {
    beam: [0.001, 0.028, 0.048, 0.06, 0.067, 0.071, 0.073, 0.074, 0.074],
    sheer: [0.142, 0.128, 0.117, 0.11, 0.105, 0.102, 0.1, 0.098, 0.09],
    taper: 0.62,
    torn: true,
    skin: steel,
  }
  const iron: Skin = { color: [0.95, 0.84, 0.72], wet: 0.9 }
  hullOf(b, hull)
  rails(b, hull, 0.005, 0.7, iron)
  rusticles(b, hull, 90, { color: [1.2, 0.76, 0.46], wet: 0.8 })
  gunHouse(b, [0.22, 0.11, 0], 0.022, 0.25, iron)
  box(b, [0.08, 0.117, 0], [0.13, 0.03, 0.09], steel)
  gunHouse(b, [0.095, 0.132, 0], 0.018, -0.15, iron)
  box(b, [-0.03, 0.135, 0], [0.12, 0.07, 0.085], steel)
  box(b, [-0.03, 0.18, 0], [0.085, 0.022, 0.07], steel)
  b.tube(
    [
      [-0.12, 0.09, 0],
      [-0.15, 0.24, 0.03],
      [-0.22, 0.31, 0.09],
    ],
    (t) => 0.006 * (1 - 0.6 * t),
    iron,
    24,
    8,
  )
}

/** A steel ball for two people, hanging from one cable. Centred on the ball. */
export function bathysphere(b: MeshBuilder) {
  const paint: Skin = {
    color: (u, v) => {
      const k = 0.8 + 0.35 * noise2(u * 9, v * 14)
      return [k * 0.92, k * 0.98, k]
    },
    wet: 0.95,
  }
  const steel: Skin = { color: tone(0.75), wet: 0.9 }
  const ring = (
    at: Vec3,
    turn: Vec3,
    rows: readonly (readonly [number, number])[],
    skin: Skin,
  ) => b.at(at, turn, 1, () => b.bell(rows, skin, { nu: 18, nv: 40 }))
  b.ball([0, 0, 0], [0.36, 0.36, 0.36], paint, 48, 64)
  // Three windows look forwards.
  for (const a of [-0.42, 0, 0.42]) {
    const at: Vec3 = [Math.sin(a) * 0.33, 0.03, Math.cos(a) * 0.33]
    ring(
      at,
      [Math.PI / 2, 0, -a],
      [
        [0.001, 0.045],
        [0.04, 0.045],
        [0.046, 0.075],
        [0.066, 0.08],
        [0.075, 0.07],
        [0.08, 0],
      ],
      {
        color: (u) => tone(u < 0.3 ? 0.04 : 0.8),
        wet: 0.9,
      },
    )
    for (let k = 0; k < 8; k += 1) {
      const t = (k / 8) * TAU
      const dx = 0.057 * Math.cos(t)
      b.ball(
        [
          at[0] * 1.24 + dx * Math.cos(a),
          at[1] + 0.057 * Math.sin(t),
          at[2] * 1.24 - dx * Math.sin(a),
        ],
        [0.0065, 0.0065, 0.0065],
        steel,
        6,
        8,
      )
    }
  }
  // The round door is held by ten heavy bolts.
  ring(
    [0.33, 0, -0.06],
    [0, 0, -Math.PI / 2],
    [
      [0.001, 0.045],
      [0.13, 0.04],
      [0.145, 0.03],
      [0.15, 0],
    ],
    steel,
  )
  for (let k = 0; k < 10; k += 1) {
    const t = (k / 10) * TAU
    b.ball(
      [0.375, 0.12 * Math.sin(t), -0.06 + 0.12 * Math.cos(t)],
      [0.018, 0.013, 0.013],
      steel,
      6,
      8,
    )
  }
  // Lifting ring, cable and the hose that carried power and the telephone.
  ring(
    [0, 0.34, 0],
    [0, 0, 0],
    [
      [0.001, 0.09],
      [0.03, 0.09],
      [0.05, 0.05],
      [0.1, 0.01],
    ],
    steel,
  )
  b.tube(
    [
      [0, 0.4, 0],
      [0, 1.8, 0],
      [0, 3.4, 0],
    ],
    // It thins out towards the ship far above, which nobody can see from here.
    (t) => (0.006 + 0.0006 * Math.sin(t * 900)) * (1 - t),
    steel,
    240,
    8,
  )
  b.tube(
    [
      [-0.12, 0.33, 0],
      [-0.1, 0.6, 0.01],
      [-0.02, 0.95, 0.02],
      [0.02, 1.8, 0.02],
      [-0.01, 3.4, 0.02],
    ],
    (t) => 0.008 * (1 - t),
    { color: tone(0.18), wet: 0.9 },
    80,
    8,
  )
  // It stood on two wooden runners.
  for (const s of [-1, 1]) {
    box(b, [s * 0.18, -0.39, 0], [0.06, 0.05, 0.62], {
      color: [0.9, 0.68, 0.45],
      wet: 0.8,
    })
    for (const z of [-0.2, 0.2]) {
      post(b, [s * 0.18, -0.37, z], [s * 0.14, -0.26, z * 0.9], 0.022, steel)
    }
  }
}

/** The bathyscaphe Trieste: a float full of petrol with a crew ball under it. */
export function trieste(b: MeshBuilder) {
  const paint: Skin = {
    color: (u, v) => {
      // Sea-worn paint: dark plate seams, water streaks and cloudy patches.
      const seam = (u * 11) % 1 < 0.05 ? 0.45 : 1
      const streak = 0.8 + 0.4 * noise2(u * 90, v * 2)
      const k = (0.34 + 0.24 * noise2(u * 14, v * 6)) * seam * streak
      return [k, k, k * 0.96]
    },
    wet: 0.95,
  }
  const steel: Skin = { color: tone(0.55), wet: 0.9 }
  b.body(
    [
      [0.5, 0.215, 0.185, 0.012],
      [0.46, 0.262, 0.14, 0.058],
      [0.36, 0.292, 0.108, 0.09],
      [0.1, 0.3, 0.1, 0.1],
      [-0.2, 0.3, 0.1, 0.1],
      [-0.38, 0.29, 0.11, 0.088],
      [-0.47, 0.258, 0.145, 0.052],
      [-0.5, 0.215, 0.19, 0.012],
    ],
    paint,
    { nu: 220, nv: 44, relief: (u) => ((u * 11) % 1 < 0.05 ? 0.012 : 0) },
  )
  // Tower, walkway rails and the propellers on top.
  b.body(
    [
      [0.055, 0.385, 0.28, 0.035],
      [0.03, 0.385, 0.28, 0.045],
      [-0.03, 0.385, 0.28, 0.045],
      [-0.055, 0.385, 0.28, 0.035],
    ],
    paint,
    { nu: 20, nv: 24, power: 0.35 },
  )
  for (const s of [-1, 1]) {
    b.tube(
      [
        [0.38, 0.318, s * 0.045],
        [0, 0.33, s * 0.05],
        [-0.4, 0.316, s * 0.045],
      ],
      () => 0.0016,
      steel,
      40,
      5,
    )
    for (let i = 0; i < 17; i += 1) {
      const x = lerp(0.38, -0.4, i / 16)
      post(b, [x, 0.28, s * 0.05], [x, 0.327, s * 0.049], 0.0014, steel)
    }
  }
  for (const x of [0.27, 0.32]) {
    b.at([x, 0.345, 0], [0, 0, 0], 1, () => {
      b.ball([0, 0, 0], [0.018, 0.01, 0.01], steel, 10, 12)
      for (let k = 0; k < 3; k += 1) {
        b.at([0.018, 0, 0], [(k / 3) * TAU, 0, 0], 1, () =>
          b.fin(
            [0.002, 0.004, -0.003],
            [-0.002, 0.004, 0.003],
            [0.004, 0.032, -0.006],
            [-0.004, 0.032, 0.006],
            steel,
          ),
        )
      }
    })
    post(b, [x, 0.29, 0], [x, 0.34, 0], 0.005, steel)
  }
  // Iron pellets in two tubs held it down; dropping them brought the crew home.
  for (const x of [0.25, -0.25]) {
    b.at([x, 0.075, 0], [0, 0, 0], 1, () =>
      b.bell(
        [
          [0.04, 0.045],
          [0.042, 0.01],
          [0.04, -0.02],
          [0.014, -0.045],
          [0.001, -0.046],
        ],
        steel,
        { nu: 20, nv: 28 },
      ),
    )
  }
  // The crew ball and its window.
  b.ball([0.02, 0.062, 0], [0.06, 0.06, 0.06], { ...steel, color: tone(0.95) }, 30, 40)
  b.at([0.075, 0.05, 0.012], [0, 0, -Math.PI / 2], 1, () =>
    b.bell(
      [
        [0.001, 0.004],
        [0.008, 0.004],
        [0.01, 0.01],
        [0.015, 0.009],
        [0.018, -0.004],
      ],
      { color: (u) => tone(u < 0.35 ? 0.03 : 0.7), wet: 0.9 },
      { nu: 14, nv: 24 },
    ),
  )
  for (const x of [0.14, -0.1]) {
    for (const s of [-1, 1]) {
      post(b, [x, 0.11, s * 0.04], [lerp(x, 0.02, 0.6), 0.075, s * 0.03], 0.004, steel)
    }
  }
}
