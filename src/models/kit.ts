import {
  BufferAttribute,
  BufferGeometry,
  Euler,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three'

export type Vec3 = readonly [number, number, number]
type Field<T> = T | ((u: number, v: number) => T)

/** What a surface is made of. The creature shader shades each kind differently. */
export const KIND = {
  scales: 0,
  smooth: 1,
  wrinkled: 2,
  shell: 3,
  eye: 4,
  comb: 5,
  jelly: 6,
} as const

export interface Skin {
  color: Field<Vec3>
  kind?: number
  /** Own light, 0 to 1. The order decides when a flash wave reaches this point. */
  glow?: Field<number>
  order?: Field<number>
  alpha?: Field<number>
  wet?: Field<number>
  /** How much light passes through, for fins and jelly. */
  thin?: Field<number>
  /** Loose parts that trail behind the body. */
  sway?: Field<number>
  /** Fins and wings that beat. */
  flap?: Field<number>
  /** Bells and mantles that pump. */
  pulse?: Field<number>
  phase?: Field<number>
  /** Parts that can turn or come off: 1 or 2. Zero stays with the body. */
  part?: number
}

const TAU = Math.PI * 2

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
]
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

/** Repeatable noise from 0 to 1, so every visit builds the same animal. */
export function hash(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453
  return s - Math.floor(s)
}

function cells(x: number, y: number): number {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = smooth(0, 1, x - ix)
  const fy = smooth(0, 1, y - iy)
  const at = (a: number, b: number) => hash(a * 1.7 + b * 57.3)
  return lerp(
    lerp(at(ix, iy), at(ix + 1, iy), fx),
    lerp(at(ix, iy + 1), at(ix + 1, iy + 1), fx),
    fy,
  )
}

/** Two turned layers, so markings look grown rather than drawn on a grid. */
export function noise2(x: number, y: number): number {
  const a = cells(x * 0.8 + y * 0.6, y * 0.8 - x * 0.6)
  const b = cells(x * 1.1 - y * 1.7 + 31, y * 1.1 + x * 1.7 + 17)
  return Math.min(Math.max((a * 0.62 + b * 0.38 - 0.5) * 1.4 + 0.5, 0), 1)
}

/** Catmull-Rom through rows of numbers; t runs from 0 to 1 over all rows. */
export function spline(rows: readonly (readonly number[])[], t: number): number[] {
  const last = rows.length - 1
  const x = Math.min(Math.max(t, 0), 1) * last
  const i = Math.min(Math.floor(x), last - 1)
  const f = x - i
  const a = rows[Math.max(i - 1, 0)]
  const b = rows[i]
  const c = rows[i + 1]
  const d = rows[Math.min(i + 2, last)]
  return b.map(
    (value, k) =>
      0.5 *
      (2 * value +
        (c[k] - a[k]) * f +
        (2 * a[k] - 5 * value + 4 * c[k] - d[k]) * f * f +
        (3 * value - a[k] - 3 * c[k] + d[k]) * f * f * f),
  )
}

const read = <T>(field: Field<T> | undefined, u: number, v: number, fallback: T): T =>
  field === undefined
    ? fallback
    : typeof field === 'function'
      ? (field as (u: number, v: number) => T)(u, v)
      : field

const A = new Vector3()
const B = new Vector3()
const C = new Vector3()

export class MeshBuilder {
  private position: number[] = []
  private normal: number[] = []
  private uv: number[] = []
  private color: number[] = []
  private look: number[] = []
  private move: number[] = []
  private kind: number[] = []
  private index: number[] = []
  /** Clear parts are drawn after solid ones, so organs show through the skin. */
  private clearIndex: number[] = []
  private matrix = new Matrix4()

  /** Share of the full number of triangles along each side of a surface. */
  private readonly detail: number

  constructor(detail = 1) {
    this.detail = detail
  }

  /** Runs `make` with everything moved, turned and scaled. */
  at(position: Vec3, rotation: Vec3, scale: number | Vec3, make: () => void): void {
    const before = this.matrix.clone()
    const size = typeof scale === 'number' ? ([scale, scale, scale] as const) : scale
    this.matrix.multiply(
      new Matrix4().compose(
        new Vector3(...position),
        new Quaternion().setFromEuler(new Euler(...rotation)),
        new Vector3(...size),
      ),
    )
    make()
    this.matrix.copy(before)
  }

  /** The one primitive everything else is made of: a grid bent by `point`. */
  surface(
    fullU: number,
    fullV: number,
    point: (u: number, v: number) => Vec3,
    skin: Skin,
    closed = false,
    field: (u: number, v: number) => readonly [number, number] = (u, v) => [u, v],
  ): void {
    const nu = Math.max(Math.min(fullU, 3), Math.round(fullU * this.detail))
    const nv = Math.max(Math.min(fullV, 5), Math.round(fullV * this.detail))
    const start = this.position.length / 3
    const index = skin.kind === KIND.jelly ? this.clearIndex : this.index
    const width = nv + 1
    const grid = new Float32Array((nu + 1) * width * 3)

    for (let i = 0; i <= nu; i += 1) {
      for (let j = 0; j <= nv; j += 1) {
        A.set(...point(i / nu, j / nv)).applyMatrix4(this.matrix)
        A.toArray(grid, (i * width + j) * 3)
      }
    }

    const get = (target: Vector3, i: number, j: number) =>
      target.fromArray(grid, (i * width + j) * 3)
    const alongV = (target: Vector3, i: number, j: number) => {
      const next = j < nv ? j + 1 : closed ? 1 : j
      const back = j > 0 ? j - 1 : closed ? nv - 1 : j
      get(target, i, next).sub(get(C, i, back))
      return target
    }

    for (let i = 0; i <= nu; i += 1) {
      for (let j = 0; j <= nv; j += 1) {
        const u = i / nu
        const v = j / nv
        get(A, Math.min(i + 1, nu), j).sub(get(C, Math.max(i - 1, 0), j))
        alongV(B, i, j)
        if (B.lengthSq() < 1e-12) alongV(B, i < nu / 2 ? i + 1 : i - 1, j)
        A.cross(B).normalize()
        this.normal.push(A.x, A.y, A.z)
        get(A, i, j)
        this.position.push(A.x, A.y, A.z)

        const [fu, fv] = field(u, v)
        this.uv.push(fu, fv)
        this.color.push(...read(skin.color, fu, fv, [1, 1, 1] as Vec3))
        this.look.push(
          read(skin.glow, fu, fv, 0),
          read(skin.alpha, fu, fv, 1),
          read(skin.wet, fu, fv, 0.5),
          read(skin.thin, fu, fv, 0),
        )
        this.move.push(
          read(skin.sway, fu, fv, 0),
          read(skin.flap, fu, fv, 0),
          read(skin.pulse, fu, fv, 0),
          read(skin.phase, fu, fv, 0),
        )
        this.kind.push(
          skin.kind ?? KIND.smooth,
          skin.part ?? 0,
          read(skin.order, fu, fv, 0),
        )

        if (i < nu && j < nv) {
          const k = start + i * width + j
          index.push(k, k + width, k + 1, k + 1, k + width, k + width + 1)
        }
      }
    }
  }

  /**
   * A body along x, head first. Rows are [x, top, bottom, half width].
   * Skin fields get (0 at the head to 1 at the tail, -1 belly to 1 back).
   */
  body(
    rows: readonly (readonly [number, number, number, number])[],
    skin: Skin,
    {
      nu = 72,
      nv = 32,
      power = 1,
      relief,
    }: {
      nu?: number
      nv?: number
      power?: number
      relief?: (u: number, up: number, side: number) => number
    } = {},
  ): void {
    const round = (x: number) => Math.sign(x) * Math.abs(x) ** power
    this.surface(
      nu,
      nv,
      (u, v) => {
        const [x, top, bottom, w] = spline(rows, u)
        const up = Math.sin(v * TAU)
        const side = Math.cos(v * TAU)
        // Both ends close in a small dome.
        const end = Math.min(u, 1 - u) / 0.025
        const k =
          (1 + (relief?.(u, up, side) ?? 0)) *
          (end < 1 ? Math.sqrt(1 - (1 - end) ** 2) : 1)
        return [
          x,
          (top + bottom) / 2 + (round(up) * (top - bottom) * k) / 2,
          round(side) * w * k,
        ]
      },
      skin,
      true,
      (u, v) => [u, Math.sin(v * TAU)],
    )
  }

  /** A round tube through points. Skin fields get (0 root to 1 tip, around). */
  tube(
    path: readonly Vec3[],
    radius: (u: number) => number,
    skin: Skin,
    nu = 24,
    nv = 8,
    flat = 1,
  ): void {
    const end = path[path.length - 1]
    const run = new Vector3(...end).sub(new Vector3(...path[0]))
    const ref =
      Math.abs(run.z) < 0.7 * run.length() ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0)
    // Free ends are rounded; rings stay whole.
    const ring = run.length() < 1e-4
    const p = new Vector3()
    const t = new Vector3()
    const n = new Vector3()
    const b = new Vector3()
    this.surface(
      nu,
      nv,
      (u, v) => {
        p.set(...(spline(path, u) as unknown as Vec3))
        t.set(...(spline(path, Math.min(u + 0.01, 1)) as unknown as Vec3))
        n.set(...(spline(path, Math.max(u - 0.01, 0)) as unknown as Vec3))
        t.sub(n)
        n.crossVectors(t, ref).normalize()
        b.crossVectors(t, n).normalize()
        const end = (u - 0.93) / 0.07
        const r =
          radius(u) * (!ring && end > 0 ? Math.sqrt(Math.max(1 - end * end, 0)) : 1)
        p.addScaledVector(n, Math.cos(v * TAU) * r)
        p.addScaledVector(b, Math.sin(v * TAU) * r * flat)
        return [p.x, p.y, p.z]
      },
      skin,
      true,
    )
  }

  /**
   * A fin or web between a root edge and a tip edge.
   * Skin fields get (0 front to 1 back, 0 root to 1 tip).
   */
  fin(
    rootFront: Vec3,
    rootBack: Vec3,
    tipFront: Vec3,
    tipBack: Vec3,
    skin: Skin,
    { nu = 14, nv = 8, notch = 0, bulge = 0, ruffle = 0, frill = 5 } = {},
  ): void {
    this.surface(
      nu,
      nv,
      (u, v) => {
        const reach = v * (1 - notch * Math.sin(Math.PI * u))
        const p = mix(mix(rootFront, rootBack, u), mix(tipFront, tipBack, u), reach)
        const push = Math.sin(Math.PI * v) * bulge * (0.5 - u)
        return [
          p[0] + push,
          p[1],
          p[2] + ruffle * v * Math.sin(u * Math.PI * 2 * frill + v * 2),
        ]
      },
      skin,
    )
  }

  /** Ellipsoid. Skin fields get (0 pole to 1 pole along y, around). */
  ball(center: Vec3, radius: Vec3, skin: Skin, nu = 14, nv = 18): void {
    this.surface(
      nu,
      nv,
      (u, v) => [
        center[0] + Math.sin(u * Math.PI) * Math.cos(v * TAU) * radius[0],
        center[1] + Math.cos(u * Math.PI) * radius[1],
        center[2] + Math.sin(u * Math.PI) * Math.sin(v * TAU) * radius[2],
      ],
      skin,
      true,
    )
  }

  /**
   * A bell around the y axis from rows of [radius, y], top first.
   * Skin fields get (0 top to 1 edge, around).
   */
  bell(
    rows: readonly (readonly [number, number])[],
    skin: Skin,
    { nu = 40, nv = 72, lobes = 0, lobe = 0, ribs = 0, rib = 0 } = {},
  ): void {
    this.surface(
      nu,
      nv,
      (u, v) => {
        const [r, y] = spline(rows, u)
        const a = v * TAU
        const edge = smooth(0.6, 1, u)
        const k = 1 + rib * Math.cos(a * ribs) * Math.sin(u * Math.PI)
        const drop = lobe * edge * Math.abs(Math.sin((a * lobes) / 2))
        return [Math.cos(a) * r * k, y - drop, Math.sin(a) * r * k]
      },
      skin,
      true,
    )
  }

  /** An eye looking along `gaze`. The shader draws pupil, iris and wet cornea. */
  eye(
    center: Vec3,
    radius: number,
    gaze: Vec3,
    iris: Vec3,
    { pupil = 0.42, part = 0, flat = 1, move = {} as Partial<Skin> } = {},
  ): void {
    const q = new Quaternion().setFromUnitVectors(
      new Vector3(0, 1, 0),
      new Vector3(...gaze).normalize(),
    )
    const e = new Euler().setFromQuaternion(q)
    this.at(center, [e.x, e.y, e.z], [radius, radius * flat, radius], () =>
      this.ball([0, 0, 0], [1, 1, 1], {
        ...move,
        color: iris,
        kind: KIND.eye,
        wet: 1,
        thin: pupil,
        part,
      }),
    )
  }

  get vertexCount(): number {
    return this.position.length / 3
  }

  get points(): readonly number[] {
    return this.position
  }

  get normals(): readonly number[] {
    return this.normal
  }

  finish(posed?: MeshBuilder): BufferGeometry {
    const geometry = new BufferGeometry()
    const set = (name: string, data: readonly number[], size: number) =>
      geometry.setAttribute(name, new BufferAttribute(new Float32Array(data), size))
    set('position', this.position, 3)
    set('normal', this.normal, 3)
    set('uv', this.uv, 2)
    set('aColor', this.color, 3)
    set('aLook', this.look, 4)
    set('aMove', this.move, 4)
    set('aKind', this.kind, 3)
    if (posed) {
      if (posed.vertexCount !== this.vertexCount) {
        throw new Error('Both poses of an animal must use the same parts.')
      }
      set('aPose', posed.points, 3)
      set('aPoseNormal', posed.normals, 3)
    }
    geometry.setIndex(this.index.concat(this.clearIndex))
    geometry.addGroup(0, this.index.length, 0)
    geometry.addGroup(this.index.length, this.clearIndex.length, 1)
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    return geometry
  }
}
