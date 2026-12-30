import { Color, Vector2, Vector3, Vector4 } from 'three'
import type { Texture } from 'three'
import { EXTINCTION_RGB } from '../config/underwaterOptics'

/**
 * Light and water shared by every shader. Materials hold these same objects, so one
 * write per frame reaches all of them.
 */
export const world = {
  uTime: { value: 0 },
  uDay: { value: new Vector3(1, 1, 1) },
  uCaustics: { value: 1 },
  uLampPosition: { value: new Vector3() },
  uLampDirection: { value: new Vector3(0, 0, -1) },
  uLampPower: { value: 0 },
  uExtinction: { value: new Vector3(...EXTINCTION_RGB) },
  uWaterTint: { value: new Color(1, 1, 1) },
  uWaterUp: { value: new Color() },
  uWaterSide: { value: new Color() },
  uWaterDown: { value: new Color() },
  /** Places where something just swam past: xyz and strength. */
  uWakes: { value: [new Vector4(), new Vector4(), new Vector4(), new Vector4()] },
  /** A hunter that schools flee from: xyz and strength. */
  uHunter: { value: new Vector4() },
  uSkinDetail: { value: null as Texture | null },
  uCausticsTile: { value: null as Texture | null },
  uDetailNoise: { value: null as Texture | null },
  uRockColor: { value: null as Texture | null },
  uRockRelief: { value: null as Texture | null },
  uMudColor: { value: null as Texture | null },
  uMudRelief: { value: null as Texture | null },
}

/** Values for scene code that the shaders do not need. */
export const stage = {
  /** Camera distance travelled, after submarine weight and drift. */
  y: 0,
  depthM: 0,
  /** Pointer in clip space. */
  pointer: new Vector2(0.15, 0),
  pointerActive: false,
  pointerSpeed: 0,
  /** Where the pointer ray crosses the plane the animals swim in. */
  pointerWorld: new Vector3(),
  /** Drag and zoom while the visitor inspects an animal. */
  orbitYaw: 0,
  orbitPitch: 0,
  orbitZoom: 1,
  viewWidth: 9,
  viewHeight: 5.6,
}

let nextWake = 0

export function addWake(position: Vector3, strength: number): void {
  world.uWakes.value[nextWake].set(position.x, position.y, position.z, strength)
  nextWake = (nextWake + 1) % world.uWakes.value.length
}
