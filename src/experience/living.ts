import { Group, Mesh } from 'three'
import type { BufferGeometry, InstancedMesh, ShaderMaterial, Texture } from 'three'
import type { ModelSpec } from '../models/types'
import { createActor } from './actor'
import type { Actor, ActorPlace } from './actor'
import { createActorUniforms, createCreatureMaterials } from './creatureMaterial'
import type { ActorUniforms } from './creatureMaterial'
import { registerBiolum } from './localLights'
import { createSchool } from './school'
import { addCreatureShadow } from './shadowCasters'

type Skin = ShaderMaterial | ShaderMaterial[]

/** A body with skin, movement and behaviour. */
export interface Living {
  body: Group
  mesh: Mesh<BufferGeometry, Skin> | InstancedMesh<BufferGeometry, Skin>
  map: Texture | null
  normalMap: Texture | null
  roughnessMap: Texture | null
  actor: Actor
  uniforms: ActorUniforms
  /** Radius of the soft glow this animal casts on nearby surfaces. */
  glowRadius: number
  /** How far the body is in its second pose, 0 to 1. */
  pose: () => number
  /** Current visibility, 0 to 1. */
  opacity: () => number
  /** Dims it, or shows it at once. */
  fadeTo: (goal: number, share: number) => void
  fade: (value: number) => void
  unregister: () => void
}

export function bringToLife({
  spec,
  length,
  geometry,
  map,
  normalMap = null,
  roughnessMap = null,
  place,
  seed,
  turn = 0,
  tilt = 0,
}: {
  spec: ModelSpec
  length: number
  geometry: BufferGeometry
  map: Texture | null
  normalMap?: Texture | null
  roughnessMap?: Texture | null
  place: ActorPlace
  seed: number
  turn?: number
  tilt?: number
}): Living {
  const uniforms = createActorUniforms(spec)
  const material = createCreatureMaterials(uniforms, {
    posed: Boolean(geometry.getAttribute('aPose')),
    map,
    normalMap,
    roughnessMap,
    clear: spec.clear ?? false,
  })
  const body = new Group()
  body.scale.setScalar(length)
  const mesh = spec.school
    ? createSchool(geometry, material, spec.school, seed)
    : new Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.rotation.set(0, turn, tilt, 'YXZ')
  body.add(mesh)
  const living: Living = {
    body,
    mesh,
    map,
    normalMap,
    roughnessMap,
    actor: createActor(spec, uniforms, body, place, length),
    uniforms,
    glowRadius: Math.min(4.5, Math.max(0.9, length * 1.6)),
    pose: () => uniforms.uPose.value,
    opacity: () => uniforms.uFade.value,
    fadeTo: (goal, share) => {
      uniforms.uFade.value += (goal - uniforms.uFade.value) * share
      body.visible = uniforms.uFade.value > 0.02
    },
    fade: (value) => {
      uniforms.uFade.value = value
    },
    unregister: () => {},
  }
  const unregisterBiolum = registerBiolum(living)
  const unregisterShadow = spec.clear ? () => {} : addCreatureShadow(mesh, uniforms)
  living.unregister = () => {
    unregisterBiolum()
    unregisterShadow()
  }
  return living
}
