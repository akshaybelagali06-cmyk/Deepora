import { KIND, hash, lerp, mix, noise2, smooth } from '../kit'
import type { MeshBuilder, Skin, Vec3 } from '../kit'
import { INK } from '../palette'

const TAU = Math.PI * 2

export function scalyFoot(b: MeshBuilder): void {
  // A coiled shell with an outer layer of iron minerals.
  b.surface(
    170,
    26,
    (u, v) => {
      const a = v * TAU
      const turn = u * TAU * 2.6
      const grow = 0.055 * Math.exp(u * 1.5)
      const r = 0.045 + 0.2 * u ** 1.5
      const rib = 1 + 0.035 * Math.sin(u * 170)
      const w = grow * rib
      return [
        -0.06 + Math.cos(turn) * (r - Math.cos(a) * w * 0.9),
        0.31 - 0.19 * u + Math.sin(a) * w * 0.9,
        -Math.sin(turn) * (r - Math.cos(a) * w * 0.9),
      ]
    },
    {
      color: (u, v) => mix(INK.iron, INK.gland, 0.3 * noise2(u * 60, v * 9)),
      kind: KIND.shell,
      wet: 0.65,
    },
    true,
  )
  b.ball(
    [0.05, -0.1, 0],
    [0.33, 0.15, 0.21],
    { color: INK.snailFoot, kind: KIND.wrinkled, wet: 0.8, thin: 0.3 },
    34,
    40,
  )
  // Iron scales overlap like roof tiles on the soft foot.
  for (let row = 0; row < 7; row += 1) {
    const count = 44 - row * 3
    for (let i = 0; i < count; i += 1) {
      const a = ((i + 0.5 * (row % 2)) / count) * TAU
      const t = 1.12 + row * 0.115
      const n: Vec3 = [
        Math.sin(t) * Math.cos(a),
        Math.cos(t),
        Math.sin(t) * Math.sin(a),
      ]
      if (n[0] > 0.9) continue
      const p: Vec3 = [0.05 + n[0] * 0.33, -0.1 + n[1] * 0.15, n[2] * 0.21]
      b.surface(
        6,
        6,
        (u, v) => {
          const w = 0.03 * Math.sin(Math.PI * (0.2 + 0.62 * u)) * (v * 2 - 1)
          const l = u * 0.062
          return [
            p[0] + n[0] * (0.008 + l * 0.55) - Math.sin(a) * w,
            p[1] - l * 0.6 + 0.012,
            p[2] + n[2] * (0.008 + l * 0.55) + Math.cos(a) * w,
          ]
        },
        {
          color: mix(INK.iron, INK.gland, 0.25 * hash(i + row * 40)),
          kind: KIND.shell,
          wet: 0.75,
          sway: 0.15,
        },
      )
    }
  }
  for (const s of [-1, 1]) {
    b.tube(
      [
        [0.34, -0.03, s * 0.05],
        [0.42, 0.01, s * 0.08],
        [0.49, 0, s * 0.11],
      ],
      (u) => 0.02 * (1 - 0.7 * u),
      { color: INK.snailFoot, wet: 0.9, sway: (u) => 0.8 * u, phase: s },
      16,
      10,
    )
  }
  b.ball(
    [0.36, -0.07, 0],
    [0.065, 0.055, 0.07],
    { color: mix(INK.snailFoot, INK.pale, 0.2), wet: 0.9 },
    14,
    16,
  )
}

export function harpSponge(b: MeshBuilder): void {
  const skin: Skin = { color: INK.sponge, kind: KIND.wrinkled, wet: 0.5, thin: 0.4 }
  // Root-like holdfast, two to six vanes, each strung with upright branches.
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * TAU
    b.tube(
      [
        [0, -0.46, 0],
        [Math.cos(a) * 0.05, -0.485, Math.sin(a) * 0.05],
        [Math.cos(a) * 0.12, -0.51, Math.sin(a) * 0.12],
      ],
      (u) => 0.0095 * (1 - 0.7 * u),
      skin,
      12,
      7,
    )
  }
  for (let vane = 0; vane < 4; vane += 1) {
    const a = (vane / 4) * TAU + 0.35
    const d: Vec3 = [Math.cos(a), 0, Math.sin(a)]
    const arm = (t: number): Vec3 => [
      d[0] * 0.48 * t,
      -0.45 + 0.03 * Math.sin(t * 3),
      d[2] * 0.48 * t,
    ]
    b.tube(
      [arm(0), arm(0.33), arm(0.66), arm(1)],
      (u) => 0.0135 * (1 - 0.55 * u),
      skin,
      40,
      9,
    )
    for (let i = 0; i < 12; i += 1) {
      const t = 0.09 + (i / 12) * 0.9
      const p = arm(t)
      const h = 0.72 * (1 - 0.42 * t) * (0.92 + 0.1 * hash(i + vane * 20))
      b.tube(
        [p, [p[0], p[1] + h * 0.5, p[2]], [p[0] + 0.01 * Math.sin(i), p[1] + h, p[2]]],
        (u) => 0.0064 * (1 - 0.35 * u) + 0.0018 * hash(Math.floor(u * 40)),
        { ...skin, sway: (u) => 0.18 * u * u, phase: t * 3 + vane },
        26,
        7,
      )
      // Balls at the tips hold sperm; swellings lower down hold eggs.
      b.ball(
        [p[0] + 0.01 * Math.sin(i), p[1] + h, p[2]],
        [0.0165, 0.0165, 0.0165],
        {
          ...skin,
          color: mix(INK.sponge, INK.lily, 0.35),
          wet: 0.8,
          sway: 0.18,
          phase: t * 3 + vane,
        },
        9,
        11,
      )
      b.ball(
        [p[0], p[1] + h * 0.55, p[2]],
        [0.0095, 0.018, 0.0095],
        { ...skin, sway: 0.05, phase: t * 3 + vane },
        7,
        8,
      )
    }
  }
}

export function huntingSponge(b: MeshBuilder): void {
  const skin: Skin = {
    color: mix(INK.sponge, INK.white, 0.3),
    kind: KIND.smooth,
    wet: 0.7,
    thin: 0.5,
  }
  b.tube(
    [
      [0, -0.52, 0],
      [0.01, -0.2, 0.01],
      [0, 0.1, 0],
      [0.01, 0.42, 0],
    ],
    (u) => 0.0115 * (1 - 0.35 * u),
    skin,
    50,
    9,
  )
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU
    b.tube(
      [
        [0, -0.47, 0],
        [Math.cos(a) * 0.05, -0.5, Math.sin(a) * 0.05],
        [Math.cos(a) * 0.13, -0.52, Math.sin(a) * 0.13],
      ],
      (u) => 0.0075 * (1 - 0.7 * u),
      skin,
      10,
      6,
    )
  }
  // Side branches with hooked balls that trap small swimmers.
  for (let i = 0; i < 34; i += 1) {
    const y = -0.22 + (i / 34) * 0.64
    const a = i * 2.4
    const l = 0.2 * Math.sin(Math.PI * (0.2 + 0.7 * (i / 34)))
    const end: Vec3 = [Math.cos(a) * l, y + l * 0.45, Math.sin(a) * l]
    const move = { sway: (u: number) => 0.35 * u, phase: a }
    b.tube(
      [[0, y, 0], [end[0] * 0.55, y + l * 0.1, end[2] * 0.55], end],
      (u) => 0.0048 * (1 - 0.4 * u),
      { ...skin, ...move },
      14,
      6,
    )
    b.ball(
      end,
      [0.024, 0.024, 0.024],
      { color: INK.white, kind: KIND.jelly, alpha: 0.7, wet: 1, sway: 0.35, phase: a },
      12,
      14,
    )
  }
}

export function bambooCoral(b: MeshBuilder): void {
  // White joints with dark bands, like a stick of bamboo.
  const grow = (
    from: Vec3,
    angle: number,
    side: number,
    length: number,
    radius: number,
    level: number,
    seed: number,
  ) => {
    const d: Vec3 = [Math.sin(angle), Math.cos(angle), side]
    const end: Vec3 = [
      from[0] + d[0] * length,
      from[1] + d[1] * length,
      from[2] + d[2] * length * 0.5,
    ]
    const mid: Vec3 = [
      lerp(from[0], end[0], 0.5) + 0.02 * Math.sin(seed),
      lerp(from[1], end[1], 0.5),
      lerp(from[2], end[2], 0.5),
    ]
    b.tube(
      [from, mid, end],
      (u) =>
        radius *
        (1 - 0.35 * u) *
        (1 - 0.18 * smooth(0.8, 1, Math.sin(u * length * 60))),
      {
        color: (u) =>
          mix(
            mix(INK.sponge, INK.coral, 0.75),
            INK.gland,
            smooth(0.8, 0.95, Math.sin(u * length * 60)),
          ),
        kind: KIND.wrinkled,
        wet: 0.45,
        glow: (u) =>
          level > 0 ? 0.35 * smooth(0.6, 0.9, hash(Math.floor(u * 30) + seed)) : 0,
        order: end[1] * 0.5 + 0.5,
        sway: (u) => 0.05 * level * u,
        phase: seed,
      },
      26,
      8,
    )
    // Eight-armed polyps feed from the current.
    const polyps = Math.round(length * 44)
    for (let i = 0; i < polyps && level > 0; i += 1) {
      const t = (i + 0.5) / polyps
      const p = mix(from, end, t)
      const a = hash(seed * 3 + i * 1.9) * TAU
      const l = 0.017 + 0.009 * hash(i + seed)
      b.tube(
        [
          p,
          [p[0] + Math.cos(a) * l * 0.6, p[1] + 0.006, p[2] + Math.sin(a) * l * 0.6],
          [p[0] + Math.cos(a) * l, p[1] + 0.012, p[2] + Math.sin(a) * l],
        ],
        (u) => 0.0032 + 0.0042 * smooth(0.6, 1, u),
        {
          color: mix(INK.coral, INK.pale, 0.45),
          wet: 0.8,
          thin: 0.6,
          glow: 0.5,
          order: p[1] * 0.5 + 0.5,
          sway: 0.05 * level + 0.05,
          phase: seed,
        },
        5,
        6,
      )
    }
    if (level >= 3) return
    const forks = level === 0 ? 3 : 2
    for (let i = 0; i < forks; i += 1) {
      const f = forks === 3 ? i - 1 : i * 2 - 1
      grow(
        level === 0 ? mix(from, end, 0.55 + 0.22 * i) : end,
        angle * 0.7 + f * (0.42 + 0.14 * hash(seed + i)),
        0.4 * (hash(seed * 5 + i) - 0.5),
        length * (level === 0 ? 0.72 : 0.78),
        radius * 0.62,
        level + 1,
        seed * 2 + i + 1,
      )
    }
  }
  b.ball(
    [0, -0.5, 0],
    [0.08, 0.03, 0.07],
    { color: INK.sponge, kind: KIND.wrinkled, wet: 0.3 },
    14,
    18,
  )
  grow([0, -0.5, 0], 0.05, 0, 0.38, 0.024, 0, 1)
}

export function predatoryTunicate(b: MeshBuilder): void {
  b.tube(
    [
      [0, -0.52, 0],
      [0.01, -0.3, 0],
      [-0.01, -0.12, 0],
    ],
    (u) => 0.02 + 0.03 * u * u,
    { color: INK.tunicate, kind: KIND.jelly, alpha: 0.75, wet: 0.95 },
    30,
    16,
  )
  b.ball([-0.05, 0.08, 0], [0.06, 0.09, 0.05], { color: INK.gland, wet: 0.9 }, 16, 16)
  const skin: Skin = { color: INK.tunicate, kind: KIND.jelly, alpha: 0.42, wet: 1 }
  // Two lips form a hood that snaps shut on small animals.
  for (const upper of [1, -1]) {
    b.surface(
      30,
      46,
      (u, v) => {
        const a = lerp(-1.75, 1.75, v)
        const open = upper > 0 ? 0.42 : -0.3
        const r = 0.05 + 0.27 * Math.sin(u * 1.6)
        return [
          0.02 + Math.cos(a) * r + 0.06 * u,
          0.13 + open * u ** 1.3 * (0.5 + 0.5 * Math.cos(a * 0.8)) + upper * 0.02,
          Math.sin(a) * r * 0.92,
        ]
      },
      {
        ...skin,
        part: upper > 0 ? 1 : 0,
        sway: (u) => 0.2 * u,
        alpha: (u) => 0.4 + 0.3 * smooth(0.85, 1, u),
      },
    )
  }
  b.surface(
    44,
    40,
    (u, v) => {
      const a = v * TAU
      const r = 0.17 * Math.sin(Math.PI * (0.12 + 0.72 * u)) ** 0.7
      return [-0.03 + Math.cos(a) * r, -0.13 + 0.34 * u, Math.sin(a) * r * 0.9]
    },
    skin,
    true,
  )
}

export function stalkedAscidian(b: MeshBuilder): void {
  b.tube(
    [
      [0, -0.52, 0],
      [0.03, -0.25, 0.01],
      [-0.02, 0.02, 0],
      [0, 0.2, 0],
    ],
    (u) => 0.0085 + 0.004 * u,
    {
      color: INK.tunicate,
      kind: KIND.jelly,
      alpha: 0.85,
      wet: 0.9,
      sway: (u) => 0.35 * u * u,
    },
    60,
    9,
  )
  b.ball(
    [0.01, 0.31, 0],
    [0.035, 0.05, 0.03],
    { color: INK.gland, wet: 0.9, sway: 0.4 },
    14,
    14,
  )
  // A clear body strains food from the water.
  b.surface(
    50,
    48,
    (u, v) => {
      const a = v * TAU
      const r =
        0.135 *
        Math.sin(Math.PI * (0.07 + 0.88 * u)) ** 0.62 *
        (1 + 0.04 * Math.cos(a * 8))
      return [Math.cos(a) * r, 0.18 + 0.32 * u, Math.sin(a) * r * 0.8]
    },
    {
      color: INK.tunicate,
      kind: KIND.jelly,
      alpha: 0.32,
      wet: 1,
      sway: 0.4,
      pulse: 0.3,
    },
    true,
  )
  for (const [x, y] of [
    [0.075, 0.47],
    [-0.07, 0.42],
  ] as const) {
    b.tube(
      [
        [x * 0.8, y - 0.03, 0],
        [x, y, 0],
        [x * 1.35, y + 0.03, 0],
      ],
      (u) => 0.03 - 0.006 * u,
      { color: INK.tunicate, kind: KIND.jelly, alpha: 0.6, wet: 1, sway: 0.4 },
      12,
      14,
    )
  }
}

export function seepClam(b: MeshBuilder): void {
  // A bed of clams standing half buried in the mud.
  const clam = (x: number, z: number, size: number, turn: number, tilt: number) => {
    b.at([x, -0.12, z], [0, turn, tilt], size, () => {
      for (const s of [-1, 1]) {
        b.surface(
          34,
          30,
          (u, v) => {
            const r = u ** 0.85
            const a = v * TAU
            const y = Math.sin(a) * r * 0.36
            const px = Math.cos(a) * r * 0.62 + 0.08 * Math.max(-Math.sin(a), 0) * r
            return [
              px,
              y + 0.12,
              s *
                (0.2 * Math.sqrt(Math.max(1 - r * r, 0)) +
                  0.012 +
                  0.014 * Math.max(Math.sin(a), 0) * r),
            ]
          },
          {
            color: (u, v) =>
              mix(
                mix(INK.clam, INK.white, 0.3),
                INK.gland,
                0.5 * smooth(0.6, 1, Math.sin(u * 60)) * 0.5 +
                  0.35 * noise2(u * 10, Math.abs(v - 0.5) * 9),
              ),
            kind: KIND.shell,
            wet: 0.5,
          },
        )
      }
      // Red siphons between the shells: the blood carries the gas it lives on.
      for (const k of [-1, 1]) {
        b.tube(
          [
            [k * 0.09, 0.4, 0],
            [k * 0.11, 0.49, 0],
            [k * 0.13, 0.55, 0],
          ],
          (u) => 0.05 - 0.008 * u,
          {
            color: INK.clamFoot,
            wet: 0.95,
            thin: 0.5,
            sway: (u) => 0.2 * u,
            phase: x * 9 + k,
            part: 1,
          },
          10,
          12,
        )
      }
    })
  }
  for (let i = 0; i < 11; i += 1) {
    const a = i * 2.4
    const r = 0.4 * Math.sqrt(i / 11)
    clam(
      Math.cos(a) * r,
      Math.sin(a) * r * 0.9,
      0.26 + 0.08 * hash(i),
      hash(i * 3) * 3,
      0.3 * (hash(i * 5) - 0.5),
    )
  }
}

export function hadalUrchin(b: MeshBuilder): void {
  b.ball(
    [0, 0, 0],
    [0.17, 0.13, 0.17],
    { color: INK.urchin, kind: KIND.wrinkled, wet: 0.5 },
    26,
    36,
  )
  for (let i = 0; i < 420; i += 1) {
    const y = 1 - (2 * (i + 0.5)) / 420
    const r = Math.sqrt(1 - y * y)
    const a = i * 2.39996
    const n: Vec3 = [Math.cos(a) * r, y, Math.sin(a) * r]
    const root: Vec3 = [n[0] * 0.165, n[1] * 0.125, n[2] * 0.165]
    const under = y < -0.35
    const l = (under ? 0.1 : 0.3) * (0.55 + 0.55 * hash(i))
    b.tube(
      [
        root,
        [root[0] + n[0] * l * 0.5, root[1] + n[1] * l * 0.5, root[2] + n[2] * l * 0.5],
        [root[0] + n[0] * l, root[1] + n[1] * l, root[2] + n[2] * l],
      ],
      (u) => 0.0052 * (1 - 0.82 * u),
      {
        color: (u) => mix(INK.urchin, INK.white, 0.5 * u),
        kind: KIND.shell,
        wet: 0.5,
        thin: 0.3,
        sway: (u) => 0.35 * u,
        phase: a * 2,
      },
      5,
      5,
    )
  }
}

export function seaLily(b: MeshBuilder): void {
  // A jointed stalk with a crown of feather arms, bent into the current.
  const stalk: Vec3[] = [
    [-0.06, -0.52, 0],
    [-0.03, -0.25, 0.01],
    [0, 0, 0],
    [0.05, 0.18, 0],
  ]
  b.tube(
    stalk,
    (u) => 0.0105 * (1 + 0.16 * Math.sin(u * 190)) * (1 - 0.25 * u),
    {
      color: (u) => mix(INK.lily, INK.white, 0.3 + 0.2 * Math.sin(u * 190)),
      kind: KIND.shell,
      wet: 0.5,
      sway: (u) => 0.12 * u * u,
    },
    200,
    9,
  )
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU
    b.tube(
      [
        [-0.06, -0.5, 0],
        [-0.06 + Math.cos(a) * 0.05, -0.515, Math.sin(a) * 0.05],
        [-0.06 + Math.cos(a) * 0.12, -0.525, Math.sin(a) * 0.12],
      ],
      (u) => 0.0052 * (1 - 0.7 * u),
      { color: INK.lily, kind: KIND.shell, wet: 0.5 },
      9,
      6,
    )
  }
  b.ball(
    [0.055, 0.2, 0],
    [0.026, 0.03, 0.026],
    { color: INK.lily, kind: KIND.shell, wet: 0.5, sway: 0.12 },
    12,
    14,
  )
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * TAU
    const l = 0.33
    const at = (t: number): Vec3 => {
      const out = 0.03 + 0.24 * Math.sin(t * 1.9)
      return [
        0.06 + 0.1 * t + Math.cos(a) * out * 0.72,
        0.21 + l * t * (1 - 0.35 * t) + Math.cos(a) * -0.05 * t,
        Math.sin(a) * out,
      ]
    }
    const loose = (t: number) => 0.12 + 0.6 * t * t
    b.tube(
      [at(0), at(0.33), at(0.66), at(1)],
      (u) => 0.0085 * (1 - 0.8 * u),
      { color: INK.lily, kind: KIND.shell, wet: 0.5, sway: loose, phase: a },
      34,
      7,
    )
    for (let k = 0; k < 24; k += 1) {
      const t = 0.08 + (k / 24) * 0.9
      const p = at(t)
      const w = 0.062 * Math.sin(Math.PI * (0.16 + 0.76 * t))
      for (const s of [-1, 1]) {
        b.tube(
          [
            p,
            [
              p[0] - Math.sin(a) * s * w * 0.55,
              p[1] + 0.02,
              p[2] + Math.cos(a) * s * w * 0.55,
            ],
            [p[0] - Math.sin(a) * s * w, p[1] + 0.05, p[2] + Math.cos(a) * s * w],
          ],
          (u) => 0.0027 * (1 - 0.6 * u),
          {
            color: mix(INK.lily, INK.white, 0.25),
            wet: 0.5,
            thin: 0.6,
            sway: loose(t) + 0.05,
            phase: a,
          },
          5,
          4,
        )
      }
    }
  }
}

export function hadalAnemone(b: MeshBuilder): void {
  b.surface(
    60,
    44,
    (u, v) => {
      const a = v * TAU
      const r = 0.17 + 0.09 * smooth(0.35, 0, u) + 0.035 * smooth(0.7, 1, u)
      const fold = 1 + 0.03 * Math.cos(a * 20) + 0.03 * Math.sin(u * 34)
      return [Math.cos(a) * r * fold, -0.4 + 0.42 * u, Math.sin(a) * r * fold]
    },
    {
      color: (u, v) =>
        mix(INK.anemone, INK.white, 0.3 * noise2(u * 9, Math.abs(v - 0.5) * 20)),
      kind: KIND.wrinkled,
      wet: 0.8,
      thin: 0.4,
      pulse: 0.25,
    },
    true,
  )
  b.ball(
    [0, 0.02, 0],
    [0.19, 0.045, 0.19],
    { color: mix(INK.anemone, INK.wormGill, 0.35), wet: 0.95 },
    14,
    34,
  )
  b.ball([0, 0.062, 0], [0.032, 0.01, 0.02], { color: INK.mouth, wet: 0.95 }, 8, 14)
  for (let ring = 0; ring < 3; ring += 1) {
    const count = 22 + ring * 8
    for (let i = 0; i < count; i += 1) {
      const a = ((i + ring * 0.33) / count) * TAU
      const r = 0.13 + ring * 0.03
      const l = 0.36 * (0.75 + 0.35 * hash(i + ring * 40))
      const out = 0.55 + ring * 0.35
      b.tube(
        [
          [Math.cos(a) * r, 0.035, Math.sin(a) * r],
          [
            Math.cos(a) * (r + l * 0.32 * out),
            0.035 + l * 0.6,
            Math.sin(a) * (r + l * 0.32 * out),
          ],
          [
            Math.cos(a) * (r + l * 0.62 * out),
            0.035 + l * (1 - 0.24 * ring),
            Math.sin(a) * (r + l * 0.62 * out),
          ],
        ],
        (u) => 0.0135 * (1 - 0.62 * u),
        {
          color: (u) => mix(INK.anemone, INK.white, 0.45 * u),
          wet: 0.95,
          thin: 0.6,
          sway: (u) => 0.9 * u,
          phase: a * 2 + ring,
        },
        18,
        8,
      )
    }
  }
}

export function xenophyophore(b: MeshBuilder): void {
  // One giant cell in a fragile, folded house of sand and waste.
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI
    b.surface(
      44,
      60,
      (u, v) => {
        const s = v * 2 - 1
        const r = 0.42 * Math.sqrt(Math.max(1 - s * s, 0)) ** 0.8
        const wave =
          0.07 * Math.sin(s * 7 + i * 2) * (0.3 + u) + 0.03 * Math.sin(u * 11 + i)
        const x = s * 0.42 * (0.55 + 0.45 * u)
        return [
          Math.cos(a) * x - Math.sin(a) * wave,
          -0.36 + u * r * 1.55 + 0.02 * noise2(v * 20 + i, u * 9),
          Math.sin(a) * x + Math.cos(a) * wave,
        ]
      },
      {
        color: (u, v) =>
          mix(
            mix(INK.xeno, INK.tube, 0.45 * smooth(0.6, 1, u)),
            INK.mud,
            0.7 * noise2(v * 26 + i * 3, u * 14),
          ),
        kind: KIND.wrinkled,
        wet: 0.12,
        thin: 0.25,
      },
    )
  }
  b.ball(
    [0, -0.38, 0],
    [0.4, 0.06, 0.4],
    { color: INK.mud, kind: KIND.wrinkled, wet: 0.1 },
    14,
    34,
  )
}
