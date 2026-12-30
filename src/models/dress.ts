import { BufferAttribute } from 'three'
import type { BufferGeometry } from 'three'
import { KIND } from './kit'
import type { Vec3 } from './kit'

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

/** Adds the moving-part data that files do not carry. */
function dress(look: (point: Point) => Look) {
  return (geometry: BufferGeometry): void => {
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
  }
}

export const DRESSES: Readonly<Record<string, (geometry: BufferGeometry) => void>> = {
  plain: dress(() => ({})),
}
