import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import { Group, Mesh, Vector3 } from 'three'
import type { BufferGeometry, InstancedMesh, ShaderMaterial, Texture } from 'three'
import { LAYOUT, findStop } from '../lib/descent'
import { MODELS } from '../models/specs'
import type { Act, ModelSpec } from '../models/types'
import { useExploration } from '../stores/exploration'
import { createActor } from './actor'
import type { Actor } from './actor'
import { createActorUniforms, createCreatureMaterials } from './creatureMaterial'
import { createGlowBurst } from './glowBurst'
import { loadModel } from './models'
import { createSchool } from './school'
import { presences } from './stops'
import type { Presence } from './stops'
import { stage } from './world'

const MAX_FRAME_DELTA = 0.1

type Skin = ShaderMaterial | ShaderMaterial[]

interface Living {
  body: Group
  mesh: Mesh<BufferGeometry, Skin> | InstancedMesh<BufferGeometry, Skin>
  map: Texture | null
  actor: Actor
  presence: Presence
  locals: readonly (readonly [Vector3, Vector3])[]
  /** Dims everything except the animal being met. */
  fadeTo: (goal: number, share: number) => void
}

/** Steady place for an id, so an animal is met on the same side every visit. */
function spot(id: string): number {
  let n = 0
  for (const letter of id) n = (n * 31 + letter.charCodeAt(0)) % 997
  return n / 997
}

function bringToLife(
  id: string,
  spec: ModelSpec,
  length: number,
  geometry: BufferGeometry,
  map: Texture | null,
  acts: Readonly<Record<string, string>>,
): Living {
  const uniforms = createActorUniforms(spec)
  const material = createCreatureMaterials(uniforms, {
    posed: Boolean(geometry.getAttribute('aPose')),
    map,
    clear: spec.clear ?? false,
  })
  const body = new Group()
  body.scale.setScalar(length)
  const mesh = spec.school
    ? createSchool(geometry, material, spec.school, spot(id) * 1_000)
    : new Mesh(geometry, material)
  mesh.frustumCulled = false
  body.add(mesh)

  const n = spot(id)
  const free = Math.max(stage.viewWidth / 2 - length * 0.55, 0)
  const actor = createActor(
    spec,
    uniforms,
    body,
    {
      x: (n - 0.5) * 1.5 * free,
      y: LAYOUT.y.get(id) ?? 0,
      z: spec.z ?? (0.5 - spot(id + 'z')) * 0.8 - length * 0.12,
    },
    length,
  )
  const locals = Object.values(spec.points).map(
    (point) => [new Vector3(...point), new Vector3()] as const,
  )
  const keys = Object.keys(spec.points)
  return {
    body,
    mesh,
    map,
    actor,
    locals,
    fadeTo: (goal, share) => {
      uniforms.uFade.value += (goal - uniforms.uFade.value) * share
    },
    presence: {
      id,
      position: new Vector3().copy(actor.position),
      length,
      height: length * spec.tall,
      points: Object.fromEntries(keys.map((key, index) => [key, locals[index][1]])),
      perform: actor.perform,
      play: (key) => actor.play((acts[key] ?? 'nod') as Act),
    },
  }
}

function CreatureView({ id, reducedMotion }: { id: string; reducedMotion: boolean }) {
  const [living, setLiving] = useState<Living | null>(null)

  useEffect(() => {
    const stop = findStop(id)
    if (stop?.kind !== 'creature') return
    const { creature, length } = stop
    const spec = MODELS[creature.model]
    let gone = false
    let made: Living | null = null

    loadModel(creature.model, spec)
      .then(({ geometry, map }) => {
        if (gone) {
          geometry.dispose()
          map?.dispose()
          return
        }
        const acts = Object.fromEntries(
          creature.points.map(({ key, act }) => [key, act]),
        )
        made = bringToLife(id, spec, length, geometry, map, acts)
        presences.set(id, made.presence)
        setLiving(made)
      })
      .catch((error: unknown) => {
        // One missing animal must not stop the descent, but it must be reported.
        console.error(`${creature.name} did not load.`, error)
      })

    return () => {
      gone = true
      if (!made) return
      presences.delete(id)
      made.mesh.geometry.dispose()
      for (const material of [made.mesh.material].flat()) material.dispose()
      if ('isInstancedMesh' in made.mesh) made.mesh.dispose()
      made.map?.dispose()
    }
  }, [id])

  useFrame((_, delta) => {
    if (!living) return
    const { focusId } = useExploration.getState()
    const focused = focusId === id
    const quiet = focusId !== null && !focused
    const dt = Math.min(delta, MAX_FRAME_DELTA)
    living.actor.update(dt, focused, quiet, reducedMotion)
    living.body.updateMatrixWorld()
    // Frame the resting place, not every wobble, or the camera would sway along.
    living.presence.position.copy(living.actor.position)
    for (const [local, target] of living.locals) {
      target.copy(local).applyMatrix4(living.body.matrixWorld)
    }
    living.fadeTo(quiet ? 0.12 : 1, reducedMotion ? 1 : 1 - Math.exp(-4 * dt))
  }, -1)

  return living ? <primitive object={living.body} dispose={null} /> : null
}

export function Creatures({ reducedMotion }: { reducedMotion: boolean }) {
  const activeIds = useExploration((state) => state.activeIds)
  const burst = useMemo(() => createGlowBurst(), [])

  useEffect(
    () => () => {
      burst.geometry.dispose()
      burst.material.dispose()
    },
    [burst],
  )

  return (
    <>
      {activeIds.map((id) =>
        findStop(id)?.kind === 'creature' ? (
          <CreatureView id={id} key={id} reducedMotion={reducedMotion} />
        ) : null,
      )}
      <primitive object={burst} dispose={null} />
    </>
  )
}
