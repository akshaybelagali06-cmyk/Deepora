import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import { Vector3 } from 'three'
import type { BufferGeometry, Texture } from 'three'
import { LAYOUT, findStop } from '../lib/descent'
import { MODELS } from '../models/specs'
import type { Act, ModelSpec } from '../models/types'
import { useExploration } from '../stores/exploration'
import { DugongEffects } from './dugongEffects'
import { createGlowBurst } from './glowBurst'
import { bringToLife } from './living'
import type { Living } from './living'
import { loadModel } from './models'
import { PlaceView } from './PlaceView'
import { prepare } from './prepare'
import { presences } from './stops'
import type { Presence } from './stops'
import { stage } from './world'

const MAX_FRAME_DELTA = 0.1

interface Met {
  living: Living
  presence: Presence
  /** Body points: at rest, in the world, and in the second pose. */
  locals: readonly (readonly [Vector3, Vector3, Vector3])[]
  /** Height of its lowest point in the world. */
  feet: number
  /** Carries a local cloud of silt and haze. */
  cloudy: boolean
}

/** Steady place for an id, so an animal is met on the same side every visit. */
function spot(id: string): number {
  let n = 0
  for (const letter of id) n = (n * 31 + letter.charCodeAt(0)) % 997
  return n / 997
}

/** Height of the feet. The lowest arm tips may sink a little, never more than 6%. */
function soleOf(geometry: BufferGeometry): number {
  const position = geometry.getAttribute('position')
  const heights = Float32Array.from({ length: position.count }, (_, i) =>
    position.getY(i),
  ).sort()
  return Math.min(heights[Math.floor(heights.length * 0.06)], heights[0] + 0.06) + 0.025
}

const SEATED = new Set(['crawl', 'fixed'])

function meetable(
  id: string,
  spec: ModelSpec,
  length: number,
  geometry: BufferGeometry,
  map: Texture | null,
  normalMap: Texture | null,
  roughnessMap: Texture | null,
  acts: Readonly<Record<string, string>>,
): Met {
  const seated = SEATED.has(spec.habit)
  const free = Math.max(stage.viewWidth / 2 - length * 0.55, 0)
  const y = LAYOUT.y.get(id) ?? 0
  const living = bringToLife({
    spec,
    length,
    geometry,
    map,
    normalMap,
    roughnessMap,
    place: {
      // The ground is level near the middle, so animals that stand stay close to it.
      x: (spot(id) - 0.5) * (seated ? Math.min(1.8, 1.5 * free) : 1.5 * free),
      y,
      z: spec.z ?? (0.5 - spot(id + 'z')) * 0.8 - length * 0.12,
    },
    seed: spot(id) * 1_000,
  })
  const { actor } = living
  const locals = Object.entries(spec.points).map(
    ([key, point]) =>
      [
        new Vector3(...point),
        new Vector3(),
        new Vector3(...(spec.posedPoints?.[key] ?? point)),
      ] as const,
  )
  const keys = Object.keys(spec.points)
  return {
    living,
    locals,
    feet: -y + soleOf(geometry) * length,
    cloudy: Boolean(spec.skinMaps),
    presence: {
      id,
      position: new Vector3().copy(actor.position),
      length,
      height: length * spec.tall,
      seated,
      points: Object.fromEntries(keys.map((key, index) => [key, locals[index][1]])),
      perform: actor.perform,
      play: (key) => actor.play((acts[key] ?? 'nod') as Act),
    },
  }
}

function disposeOf({ living }: Met) {
  const { mesh, map, normalMap, roughnessMap } = living
  living.unregister()
  mesh.geometry.dispose()
  for (const material of [mesh.material].flat()) material.dispose()
  if ('isInstancedMesh' in mesh) mesh.dispose()
  map?.dispose()
  normalMap?.dispose()
  roughnessMap?.dispose()
}

function CreatureView({ id, reducedMotion }: { id: string; reducedMotion: boolean }) {
  const [met, setMet] = useState<Met | null>(null)
  const gl = useThree((state) => state.gl)
  const camera = useThree((state) => state.camera)

  useEffect(() => {
    const stop = findStop(id)
    if (stop?.kind !== 'creature') return
    const { creature, length } = stop
    const spec = MODELS[creature.model]
    let gone = false
    let made: Met | null = null

    async function arrive() {
      const { geometry, map, normalMap, roughnessMap } = await loadModel(
        creature.model,
        spec,
      )
      const acts = Object.fromEntries(creature.points.map(({ key, act }) => [key, act]))
      const next = meetable(
        id,
        spec,
        length,
        geometry,
        map,
        normalMap,
        roughnessMap,
        acts,
      )
      await prepare(gl, camera, next.living.body, [map, normalMap, roughnessMap])
      if (gone) {
        disposeOf(next)
        return
      }
      made = next
      presences.set(id, next.presence)
      setMet(next)
    }
    arrive().catch((error: unknown) => {
      // One missing animal must not stop the descent, but it must be reported.
      console.error(`${creature.name} did not load.`, error)
    })

    return () => {
      gone = true
      if (!made) return
      presences.delete(id)
      disposeOf(made)
    }
  }, [id, gl, camera])

  useFrame((_, delta) => {
    if (!met) return
    const { living, presence, locals } = met
    const { focusId } = useExploration.getState()
    const focused = focusId === id
    const quiet = focusId !== null && !focused
    const dt = Math.min(delta, MAX_FRAME_DELTA)
    living.actor.update(dt, focused, quiet, reducedMotion)
    living.body.updateMatrixWorld()
    // Frame the resting place, not every wobble, or the camera would sway along.
    presence.position.copy(living.actor.position)
    for (const [local, target, posed] of locals) {
      target
        .lerpVectors(local, posed, living.pose())
        .applyMatrix4(living.body.matrixWorld)
    }
    living.fadeTo(quiet ? 0 : 1, reducedMotion ? 1 : 1 - Math.exp(-4 * dt))
  }, -1)

  if (!met) return null
  const { living, presence, feet, cloudy } = met
  return (
    <>
      <primitive object={living.body} dispose={null}>
        {cloudy ? <DugongEffects living={living} /> : null}
      </primitive>
      <PlaceView
        id={id}
        reducedMotion={reducedMotion}
        size={presence.length * 0.55}
        x={living.actor.home.x}
        y={feet}
        z={living.actor.home.z}
      />
    </>
  )
}

/** Stories have no animal of their own: the place around them is the picture. */
function MilestoneView({ id, reducedMotion }: { id: string; reducedMotion: boolean }) {
  const stop = findStop(id)
  if (stop?.kind !== 'milestone') return null
  return (
    <PlaceView
      id={id}
      reducedMotion={reducedMotion}
      size={0.001}
      x={0}
      y={-(LAYOUT.y.get(id) ?? 0) - stop.milestone.height / 2}
      z={0}
    />
  )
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
        ) : (
          <MilestoneView id={id} key={id} reducedMotion={reducedMotion} />
        ),
      )}
      <primitive object={burst} dispose={null} />
    </>
  )
}
