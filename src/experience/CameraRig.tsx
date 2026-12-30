import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { MathUtils, Vector3 } from 'three'
import type { PerspectiveCamera } from 'three'
import { cameraDistance, viewHeight } from '../config/view'
import { LAYOUT } from '../lib/descent'
import { useExploration } from '../stores/exploration'
import { presences } from './stops'
import { stage } from './world'

const { damp, clamp } = MathUtils
const MAX_FRAME_DELTA = 0.1
/** The submarine follows the scroll with a little weight. */
const WEIGHT = 5.5
const FOCUS_SPEED = 2.6

export function CameraRig({ reducedMotion }: { reducedMotion: boolean }) {
  const size = useThree((state) => state.size)
  const eye = useRef(new Vector3())
  const goal = useRef(new Vector3())
  const look = useRef(new Vector3())
  const lookGoal = useRef(new Vector3())
  const started = useRef(false)
  const clock = useRef(0)

  useEffect(() => {
    const aspect = size.width / size.height
    stage.viewHeight = viewHeight(aspect)
    stage.viewWidth = stage.viewHeight * aspect
  }, [size])

  useFrame((state, delta) => {
    const camera = state.camera as PerspectiveCamera
    const dt = Math.min(delta, MAX_FRAME_DELTA)
    const { progress, focusId } = useExploration.getState()
    const aspect = size.width / size.height
    const scrollY = progress * LAYOUT.length
    const jump = !started.current || reducedMotion || Math.abs(scrollY - stage.y) > 60

    // Follow the scroll like something heavy: a soft start and a smooth stop.
    stage.y = jump ? scrollY : damp(stage.y, scrollY, WEIGHT, dt)
    clock.current += reducedMotion ? 0 : dt
    const t = clock.current
    const distance = cameraDistance(aspect)
    const presence = focusId ? presences.get(focusId) : undefined

    if (presence) {
      // Close in until the animal fills a good part of the free space.
      const wide = aspect >= 1
      const half = Math.tan((camera.fov * Math.PI) / 360)
      const across = presence.length / (2 * half * aspect * (wide ? 0.5 : 0.82))
      const down = presence.height / (2 * half * (wide ? 0.55 : 0.36))
      const reach =
        Math.max(across, down, 0.75) * stage.orbitZoom + presence.length * 0.2
      const pitch = presence.seated
        ? clamp(stage.orbitPitch + 0.16, 0.05, 1.2)
        : clamp(stage.orbitPitch, -1.2, 1.2)
      goal.current
        .set(
          Math.sin(stage.orbitYaw) * Math.cos(pitch),
          Math.sin(pitch),
          Math.cos(stage.orbitYaw) * Math.cos(pitch),
        )
        .multiplyScalar(reach)
        .add(presence.position)
      // Leave room for the text: beside the animal, or under it on a phone.
      lookGoal.current.copy(presence.position)
      const shift = wide ? reach * half * aspect * 0.3 : 0
      const shiftX = Math.cos(stage.orbitYaw) * shift
      const shiftZ = -Math.sin(stage.orbitYaw) * shift
      const drop = wide ? 0 : reach * half * 0.38
      goal.current.x += shiftX
      goal.current.z += shiftZ
      // Over ground the camera only looks down; it must not sink into the mud.
      if (!presence.seated) goal.current.y -= drop
      lookGoal.current.x += shiftX
      lookGoal.current.z += shiftZ
      lookGoal.current.y -= drop
    } else {
      const drift = reducedMotion ? 0 : 1
      goal.current.set(
        drift * Math.sin(t * 0.11) * 0.14,
        -stage.y + drift * Math.sin(t * 0.17 + 1.3) * 0.07,
        distance,
      )
      lookGoal.current.set(
        drift * Math.sin(t * 0.09) * 0.08,
        // Look up at the bright surface first, then level out on the way down.
        -stage.y +
          0.75 * Math.max(0, 1 - stage.y / 3) +
          drift * Math.sin(t * 0.13) * 0.04,
        0,
      )
    }

    if (jump) {
      eye.current.copy(goal.current)
      look.current.copy(lookGoal.current)
      started.current = true
    } else {
      const k = 1 - Math.exp(-FOCUS_SPEED * dt)
      const near = presence ? k : Math.max(k, 1 - Math.exp(-4 * dt))
      eye.current.lerp(goal.current, near)
      look.current.lerp(lookGoal.current, near)
      if (!presence) {
        // Vertical travel is already damped once; do not lag twice.
        const settle = 1 - Math.exp(-14 * dt)
        eye.current.y += (goal.current.y - eye.current.y) * settle
        look.current.y += (lookGoal.current.y - look.current.y) * settle
      }
    }

    camera.position.copy(eye.current)
    camera.lookAt(look.current)
    camera.updateMatrixWorld()
  }, -3)

  return null
}
