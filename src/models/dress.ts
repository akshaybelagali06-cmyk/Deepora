import { BufferAttribute, BufferGeometry } from 'three'
import { KIND, MeshBuilder, hash, mix, noise2, smooth } from './kit'
import type { Vec3 } from './kit'
import { INK } from './palette'

interface Point {
  x: number
  y: number
  z: number
  /** Direction the skin faces. */
  nx: number
  ny: number
  nz: number
}

interface Look {
  color?: Vec3
  kind?: number
  glow?: number
  order?: number
  alpha?: number
  wet?: number
  thin?: number
  sway?: number
  flap?: number
  pulse?: number
  phase?: number
}

interface Eye {
  /** Right eye; the left one mirrors it. */
  at: Vec3
  radius: number
  iris: Vec3
  gaze?: Vec3
  pupil?: number
}

/** Adds the moving-part data, colours and wet eyes that files do not carry. */
function dress(look: (point: Point) => Look, eye?: Eye) {
  return (geometry: BufferGeometry): BufferGeometry => {
    const position = geometry.getAttribute('position')
    const normal = geometry.getAttribute('normal')
    const count = position.count
    const color = new Float32Array(count * 3)
    const looks = new Float32Array(count * 4)
    const move = new Float32Array(count * 4)
    const kinds = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      const l = look({
        x: position.getX(i),
        y: position.getY(i),
        z: position.getZ(i),
        nx: normal.getX(i),
        ny: normal.getY(i),
        nz: normal.getZ(i),
      })
      color.set(l.color ?? [1, 1, 1], i * 3)
      looks.set([l.glow ?? 0, l.alpha ?? 1, l.wet ?? 0.5, l.thin ?? 0], i * 4)
      move.set([l.sway ?? 0, l.flap ?? 0, l.pulse ?? 0, l.phase ?? 0], i * 4)
      kinds.set([l.kind ?? KIND.smooth, 0, l.order ?? 0], i * 3)
    }
    geometry.setAttribute('aColor', new BufferAttribute(color, 3))
    geometry.setAttribute('aLook', new BufferAttribute(looks, 4))
    geometry.setAttribute('aMove', new BufferAttribute(move, 4))
    geometry.setAttribute('aKind', new BufferAttribute(kinds, 3))
    return eye ? addEyes(geometry, eye) : geometry
  }
}

function addEyes(body: BufferGeometry, { at, radius, iris, gaze, pupil }: Eye) {
  const builder = new MeshBuilder()
  for (const s of [1, -1]) {
    const [gx, gy, gz] = gaze ?? [0.15, 0.1, 1]
    builder.eye([at[0], at[1], at[2] * s], radius, [gx, gy, gz * s], iris, { pupil })
  }
  const eyes = builder.finish()
  const joined = new BufferGeometry()
  const count = body.getAttribute('position').count
  for (const name of Object.keys(body.attributes)) {
    const a = body.getAttribute(name)
    const b = eyes.getAttribute(name)
    const array = new Float32Array((a.count + b.count) * a.itemSize)
    array.set(a.array)
    array.set(b.array, a.array.length)
    joined.setAttribute(name, new BufferAttribute(array, a.itemSize))
  }
  joined.setIndex([
    ...(body.getIndex()?.array ?? Array.from({ length: count }, (_, i) => i)),
    ...Array.from(eyes.getIndex()?.array ?? [], (i) => i + count),
  ])
  body.dispose()
  eyes.dispose()
  return joined
}

/** Side fins and flippers: how far a point sits outside the body. */
const outside = (from: number, to: number) => (p: Point) =>
  smooth(from, to, Math.abs(p.z))
/** Dark back, pale belly: the camouflage of most open-water animals. */
const counter =
  (back: Vec3, belly: Vec3, at = 0) =>
  (p: Point) =>
    mix(belly, back, smooth(at - 0.45, at + 0.45, p.ny))
const blotch = (p: Point, size: number) =>
  noise2(p.x * size + 40, p.y * size + p.z * size * 0.6 + 40)

const flippers = (from: number, to: number) =>
  dress((p) => ({ flap: outside(from, to)(p) }))

export const DRESSES: Readonly<
  Record<string, (geometry: BufferGeometry) => BufferGeometry>
> = {
  plain: dress(() => ({})),
  shark: flippers(0.09, 0.3),
  whale: flippers(0.09, 0.25),
  fish: dress((p) => ({
    flap: outside(0.08, 0.2)(p) * 0.6,
    thin: smooth(-0.32, -0.45, p.x) * 0.5,
  })),
  turtle: flippers(0.2, 0.5),
  penguin: flippers(0.13, 0.2),
  // Loose feelers and arms sit in front of these two.
  nautilus: dress((p) => ({
    kind: KIND.shell,
    sway: smooth(0.12, 0.5, p.x) * smooth(0.2, 0, p.y),
    phase: p.z * 30 + p.y * 14,
    wet: 0.55,
  })),
  cuttlefish: dress((p) => ({
    sway: smooth(0.12, 0.5, p.x),
    phase: p.z * 16 + p.y * 9,
    flap: smooth(0.12, 0.2, Math.abs(p.z)) * smooth(0.12, 0, p.x) * 0.5,
    wet: 0.65,
  })),
  firefish: dress((p) => ({
    sway: 0.6 * outside(0.12, 0.4)(p),
    phase: p.x * 9 + p.z * 5,
    thin: 0.5 * outside(0.12, 0.3)(p) + 0.3 * smooth(0.16, 0.24, p.y),
  })),
  // Legs work under the armour.
  isopod: dress((p) => ({
    kind: KIND.shell,
    sway: smooth(-0.02, -0.1, p.y) * 0.6 + smooth(0.42, 0.5, p.x) * 0.5,
    phase: p.x * 26 + (p.z > 0 ? 3 : 0),
    wet: 0.45,
  })),
  prawn: dress((p) => ({
    kind: KIND.shell,
    sway: smooth(0, -0.2, p.y) * smooth(-0.3, -0.1, p.x) + smooth(0.25, 0.5, p.x) * 0.7,
    phase: p.x * 20 + (p.z > 0 ? 1.6 : 0),
    wet: 0.65,
  })),
  angler: dress((p) => {
    const lure = smooth(0.46, 0.5, p.x) * smooth(0.12, 0.2, p.y)
    return { glow: lure, order: 0, wet: 0.35, thin: smooth(-0.3, -0.45, p.x) * 0.4 }
  }),
  bigfin: dress((p) => ({
    color: [1, 1, 1],
    // Up is the head here; the long arms hang below it.
    sway: smooth(0.36, -0.5, p.y) * 1.2,
    phase: p.y * 5 + (p.x > 0 ? 1.4 : 0) + (p.z > 0 ? 0.7 : 0),
    flap: smooth(0.03, 0.09, Math.abs(p.x)) * smooth(0.34, 0.42, p.y),
    thin: 0.6,
    wet: 0.7,
  })),
  // The file has no colours: a dark suit, bare hands, a steel tank and yellow fins.
  diver: dress((p) => {
    const tank = smooth(0.08, 0.1, p.z) * smooth(0.02, 0.05, p.y)
    const fins = smooth(-0.29, -0.32, p.y)
    const hand = smooth(0.13, 0.145, p.x) * smooth(-0.05, 0.02, p.y)
    const panel = smooth(0.5, 0.56, noise2(p.x * 9 + 4, p.y * 7 + 9)) * (1 - fins)
    return {
      color: mix(
        mix(
          mix(mix(INK.suit, INK.suitPanel, 0.7 * panel), INK.tank, tank),
          INK.skin,
          hand,
        ),
        INK.fin,
        fins,
      ),
      wet: 0.45,
      // The bubbles in the file are solid; moving ones replace them.
      alpha: p.y > 0.33 ? 0 : 1,
    }
  }),
  // The file carries its own PBR skin; only the moving weights and thin edges are ours.
  dugong: dress((p) => {
    const flipper =
      outside(0.12, 0.19)(p) * smooth(-0.03, -0.13, p.y) * smooth(0, 0.1, p.x)
    const fluke = smooth(-0.34, -0.5, p.x) * smooth(-0.04, -0.15, p.y)
    return {
      kind: KIND.smooth,
      flap: flipper,
      thin: 0.38 * Math.max(flipper, fluke),
      wet: 0.4,
    }
  }),
  elephantSeal: dress(
    (p) => ({
      color: mix(
        counter(INK.sealBack, INK.sealBelly, -0.2)(p),
        INK.sealBack,
        0.5 * blotch(p, 9),
      ),
      flap: outside(0.13, 0.25)(p),
      wet: 0.45,
    }),
    { at: [0.42, 0.112, 0.037], radius: 0.012, iris: INK.eyeDark, pupil: 0.75 },
  ),
  swordfish: dress(
    (p) => ({
      color: counter(INK.swordBack, INK.swordBelly, 0)(p),
      wet: 0.75,
      flap: outside(0.05, 0.12)(p) * 0.5,
      thin: smooth(-0.4, -0.5, p.x) * 0.3,
    }),
    { at: [0.115, 0.02, 0.026], radius: 0.013, iris: INK.eyeDark, pupil: 0.62 },
  ),
  // It floats upside down, so the blue underside faces the sky.
  blueDragon: dress((p) => {
    const finger = Math.max(outside(0.09, 0.3)(p), smooth(0.06, 0.12, Math.abs(p.z)))
    const stripe = smooth(0.35, 0.65, Math.sin(Math.abs(p.z) * 60) * 0.5 + 0.5)
    return {
      color: mix(
        mix(
          INK.dragonSilver,
          INK.dragonBlue,
          smooth(-0.4, 0.5, p.ny) * (0.55 + 0.45 * stripe),
        ),
        INK.dragonBlue,
        finger * 0.85,
      ),
      wet: 0.8,
      thin: 0.4 * finger,
      sway: finger * 0.8,
      phase: p.x * 9 + p.z * 4,
    }
  }),
  fangtooth: dress(
    (p) => {
      const tooth = smooth(0.4, 0.43, p.x) * smooth(0.06, 0.03, Math.abs(p.z))
      return {
        color: mix(INK.fangtooth, INK.black, 0.5 * blotch(p, 22) + 0.2 * tooth),
        kind: KIND.scales,
        wet: 0.45,
        flap: outside(0.09, 0.16)(p),
        thin: smooth(-0.36, -0.5, p.x) * 0.4,
      }
    },
    { at: [0.3, 0.075, 0.072], radius: 0.021, iris: INK.eyeDark, pupil: 0.6 },
  ),
  gulperEel: dress(
    (p) => ({
      color: mix(
        INK.gulper,
        INK.gulperInner,
        smooth(0.2, 0.35, p.x) * smooth(0, -0.06, p.y),
      ),
      wet: 0.6,
      glow: smooth(-0.482, -0.495, p.x),
      thin: 0.4,
    }),
    { at: [0.462, 0.05, 0.012], radius: 0.006, iris: INK.eyeSilver, pupil: 0.6 },
  ),
  manta: dress(
    (p) => {
      const wing = outside(0.12, 0.6)(p)
      // Two pale shoulder patches on a black back.
      const side = Math.abs(p.z)
      const patch =
        smooth(0.05, 0.1, side) *
        smooth(0.3, 0.2, side) *
        smooth(0.1, 0.16, p.x - side * 0.2) *
        smooth(0.3, 0.2, p.x - side * 0.2)
      const top = mix(INK.mantaBack, INK.mantaBelly, 0.8 * patch)
      const spots = noise2(p.x * 34 + 9, p.z * 34 + 9) > 0.8 ? 0.85 : 0
      return {
        color: mix(
          mix(INK.mantaBelly, INK.mantaBack, spots * smooth(0.25, 0.1, Math.abs(p.z))),
          top,
          smooth(-0.35, 0, p.ny),
        ),
        kind: KIND.wrinkled,
        wet: 0.5,
        flap: wing ** 1.4,
        phase: wing * 1.1 - p.x * 1.2,
      }
    },
    { at: [0.33, 0.03, 0.19], radius: 0.012, iris: INK.eyeDark, pupil: 0.6 },
  ),
  goblinShark: dress(
    (p) => ({
      color: mix(
        mix(
          INK.goblin,
          INK.goblinFin,
          Math.max(outside(0.08, 0.22)(p), smooth(-0.3, -0.5, p.x)),
        ),
        INK.goblinFin,
        0.35 * blotch(p, 11) + 0.1 * hash(Math.floor(p.x * 90)),
      ),
      wet: 0.55,
      thin: 0.35 * outside(0.08, 0.2)(p),
      flap: outside(0.09, 0.25)(p) * 0.5,
    }),
    { at: [0.36, 0.014, 0.046], radius: 0.007, iris: INK.eyeDark, pupil: 0.7 },
  ),
}
