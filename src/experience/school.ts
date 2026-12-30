import { InstancedMesh, Matrix4, Quaternion, Euler, Vector3 } from 'three'
import type { BufferGeometry, ShaderMaterial } from 'three'
import type { School } from '../models/types'
import { hash } from '../models/kit'

/** Many bodies, one draw call. The shader opens the school around the lamp. */
export function createSchool<Skin extends ShaderMaterial | ShaderMaterial[]>(
  geometry: BufferGeometry,
  material: Skin,
  { count, spread }: School,
  seed: number,
): InstancedMesh<BufferGeometry, Skin> {
  const mesh = new InstancedMesh(geometry, material, count)
  const matrix = new Matrix4()
  const at = new Vector3()
  const turn = new Quaternion()
  const tilt = new Euler()
  const scale = new Vector3()
  for (let i = 0; i < count; i += 1) {
    const r = (k: number) => hash(seed + i * 7.3 + k) * 2 - 1
    // The first one leads in the middle, where the visitor looks.
    const k = i === 0 ? 0 : 1
    at.set(r(1) * spread[0], r(2) * spread[1], r(3) * spread[2]).multiplyScalar(k)
    at.x *= 1 - 0.4 * Math.abs(at.y / (spread[1] || 1))
    tilt.set(0, r(4) * 0.16 * k, r(5) * 0.1 * k)
    matrix.compose(
      at,
      turn.setFromEuler(tilt),
      scale.setScalar(1 - 0.28 * hash(seed + i) * k),
    )
    mesh.setMatrixAt(i, matrix)
  }
  mesh.instanceMatrix.needsUpdate = true
  return mesh
}
