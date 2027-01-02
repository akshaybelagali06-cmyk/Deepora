import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { Group, Mesh, Vector3 } from 'three'
import type { BufferGeometry, ShaderMaterial } from 'three'
import { PLACES } from '../data/places'
import { MODELS } from '../models/specs'
import { PROPS } from '../models/specs/props'
import { useExploration } from '../stores/exploration'
import type { Place, Prop } from '../types/place'
import { createGroundMaterial } from './groundMaterial'
import { bringToLife } from './living'
import type { Living } from './living'
import { loadModel } from './models'
import { createPlume } from './plume'
import { prepare } from './prepare'
import { addStaticShadow } from './shadowCasters'
import { world } from './world'

const MAX_FRAME_DELTA = 0.1

interface Built {
  root: Group
  still: Mesh<BufferGeometry, ShaderMaterial>[]
  living: Living[]
  hunter: Living | null
  /** Fades rocks, wrecks and plumes. Animals fade themselves. */
  fadeTo: (goal: number, share: number) => void
  cleanups: (() => void)[]
  dispose: () => void
}

function createBuilt(): Built {
  const cleanups: (() => void)[] = []
  const built: Built = {
    root: new Group(),
    still: [],
    living: [],
    hunter: null,
    fadeTo: (goal, share) => {
      for (const mesh of built.still) {
        const fade = mesh.material.uniforms.uFade
        fade.value += (goal - fade.value) * share
        mesh.visible = fade.value > 0.02
      }
    },
    cleanups,
    dispose: () => {
      if (built.hunter) world.uHunter.value.w = 0
      for (const living of built.living) living.unregister()
      for (const clean of built.cleanups) clean()
      // Drawn once more after this, it would take its memory back.
      built.root.removeFromParent()
      built.root.traverse((object) => {
        if (!('isMesh' in object)) return
        const mesh = object as Mesh<BufferGeometry, ShaderMaterial | ShaderMaterial[]>
        mesh.geometry.dispose()
        for (const material of [mesh.material].flat()) material.dispose()
        if ('isInstancedMesh' in mesh)
          (mesh as unknown as { dispose: () => void }).dispose()
      })
      for (const living of built.living) {
        living.map?.dispose()
        living.normalMap?.dispose()
        living.roughnessMap?.dispose()
      }
    },
  }
  return built
}

async function addGround(built: Built, place: Place, feet: Vector3, size: number) {
  if (!place.ground) return
  const { shape, look, flip, drop = 0 } = place.ground
  const { geometry } = await loadModel(shape, PROPS[shape])
  const material = createGroundMaterial(look, 1, { floor: shape !== 'cliff' })
  if (drop === 0) {
    material.uniforms.uFeet.value.copy(feet)
    material.uniforms.uFeetSize.value = size
  }
  const mesh = new Mesh(geometry, material)
  mesh.position.set(0, feet.y - drop, 0)
  if (flip) mesh.scale.x = -1
  // Lower ground first, so the fading underside of a ledge blends over what is below.
  mesh.renderOrder = feet.y - 1
  built.root.add(mesh)
  built.still.push(mesh)
  built.cleanups.push(addStaticShadow(mesh))
}

async function addProp(built: Built, prop: Prop, feet: Vector3) {
  const spec = PROPS[prop.model] ?? MODELS[prop.model]
  const { geometry, map } = await loadModel(prop.model, spec)
  const [x, y, z] = prop.at
  if (prop.look) {
    const material = createGroundMaterial(prop.look, prop.length, { object: true })
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, feet.y + y, z)
    mesh.rotation.set(0, prop.turn ?? 0, prop.tilt ?? 0, 'YXZ')
    mesh.scale.setScalar(prop.length)
    mesh.renderOrder = feet.y - 0.5
    built.root.add(mesh)
    built.still.push(mesh)
    built.cleanups.push(addStaticShadow(mesh))
    return
  }
  // Swimmers find their own way; everything else keeps the turn it was given.
  const living = bringToLife({
    spec,
    length: prop.length,
    geometry,
    map,
    place: { x, y: -(feet.y + y), z },
    seed: prop.model.length + (prop.turn ?? 0),
    turn: prop.turn,
    tilt: prop.tilt,
  })
  living.fade(0)
  built.root.add(living.body)
  built.living.push(living)
  if (prop.hunter) built.hunter = living
}

/** The seabed, rocks, wrecks, plants and extra animals around one stop. */
export function PlaceView({
  id,
  x,
  y,
  z,
  size,
  reducedMotion,
}: {
  id: string
  /** Where the animal stands: its middle, and the height of its lowest point. */
  x: number
  y: number
  z: number
  size: number
  reducedMotion: boolean
}) {
  const [built, setBuilt] = useState<Built | null>(null)
  const gl = useThree((state) => state.gl)
  const camera = useThree((state) => state.camera)

  useEffect(() => {
    const place = PLACES[id]
    if (!place) return
    let gone = false
    let shown = false
    const next = createBuilt()
    const feet = new Vector3(x, y, z)
    const jobs = [
      addGround(next, place, feet, size),
      ...(place.props ?? []).map((prop) => addProp(next, prop, feet)),
    ]
    for (const { kind, at, size: big } of place.plumes ?? []) {
      const plume = createPlume(kind, new Vector3(at[0], feet.y + at[1], at[2]), big)
      next.root.add(plume)
      next.still.push(plume)
    }
    async function settle() {
      for (const result of await Promise.allSettled(jobs)) {
        if (result.status === 'rejected') {
          console.error(`Part of the place at ${id} did not load.`, result.reason)
        }
      }
      await prepare(
        gl,
        camera,
        next.root,
        next.living.flatMap(({ map, normalMap, roughnessMap }) => [
          map,
          normalMap,
          roughnessMap,
        ]),
      )
      if (gone) {
        next.dispose()
        return
      }
      shown = true
      setBuilt(next)
    }
    settle().catch((error: unknown) => {
      console.error(`The place at ${id} did not load.`, error)
    })
    return () => {
      gone = true
      setBuilt(null)
      if (shown) next.dispose()
    }
  }, [id, x, y, z, size, gl, camera])

  useFrame((_, delta) => {
    if (!built) return
    const { focusId } = useExploration.getState()
    const dt = Math.min(delta, MAX_FRAME_DELTA)
    const quiet = focusId !== null
    // Appears softly, and makes room while a visitor looks at another animal.
    const goal = quiet && focusId !== id ? 0 : 1
    const share = reducedMotion ? 1 : 1 - Math.exp(-3 * dt)
    built.fadeTo(goal, share)
    for (const living of built.living) {
      living.actor.update(dt, false, quiet, reducedMotion)
      living.fadeTo(goal, share)
    }
    if (built.hunter) {
      const { position } = built.hunter.actor
      world.uHunter.value.set(position.x, position.y, position.z, goal)
    }
  }, -1)

  return built ? <primitive object={built.root} dispose={null} /> : null
}
