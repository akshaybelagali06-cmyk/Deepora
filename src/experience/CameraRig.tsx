import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, Vector3 } from 'three'
import { depthToSceneY, scrollToDepth } from '../lib/depth'
import { useExplorationStore } from '../stores/explorationStore'
import { dampSceneProgress, MAX_SCENE_FRAME_DELTA } from './sceneMotion'

interface CameraRigProps {
  reducedMotion: boolean
}

const BASE_X = 0
const BASE_Z = 6
const TARGET_X = 0
const TARGET_Z = 0
const SURFACE_TARGET_OFFSET_Y = 1.75
const DEEP_TARGET_OFFSET_Y = -0.35
const DRIFT_DAMP_LAMBDA = 1.4

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

export function CameraRig({ reducedMotion }: CameraRigProps) {
  const elapsedRef = useRef(0)
  const smoothedProgressRef = useRef(useExplorationStore.getState().progress)
  const targetRef = useRef(new Vector3(TARGET_X, 1.85, TARGET_Z))

  useFrame((state, delta) => {
    const camera = state.camera
    const rawProgress = useExplorationStore.getState().progress
    const smoothedProgress = dampSceneProgress(
      smoothedProgressRef.current,
      rawProgress,
      delta,
      reducedMotion,
    )
    smoothedProgressRef.current = smoothedProgress

    const depthMeters = scrollToDepth(smoothedProgress)
    const baseY = depthToSceneY(depthMeters)
    const surfaceLookBlend = 1 - smoothstep(10, 140, depthMeters)
    const targetY =
      baseY +
      MathUtils.lerp(DEEP_TARGET_OFFSET_Y, SURFACE_TARGET_OFFSET_Y, surfaceLookBlend)

    if (reducedMotion) {
      camera.position.set(BASE_X, baseY, BASE_Z)
      targetRef.current.set(TARGET_X, targetY, TARGET_Z)
      camera.lookAt(targetRef.current)
      return
    }

    const safeDelta = Math.min(delta, MAX_SCENE_FRAME_DELTA)
    elapsedRef.current += safeDelta

    const elapsed = elapsedRef.current
    // Drift dampens slightly in extreme depths for a calm abyssal stillness.
    const driftScale = MathUtils.lerp(0.45, 1, 1 - smoothstep(200, 4_000, depthMeters))
    const desiredX = BASE_X + Math.sin(elapsed * 0.11) * 0.14 * driftScale
    const desiredY = baseY + Math.sin(elapsed * 0.17 + 1.3) * 0.08 * driftScale

    camera.position.x = MathUtils.damp(
      camera.position.x,
      desiredX,
      DRIFT_DAMP_LAMBDA,
      safeDelta,
    )
    camera.position.y = MathUtils.damp(
      camera.position.y,
      desiredY,
      DRIFT_DAMP_LAMBDA,
      safeDelta,
    )
    camera.position.z = MathUtils.damp(
      camera.position.z,
      BASE_Z,
      DRIFT_DAMP_LAMBDA,
      safeDelta,
    )

    targetRef.current.set(
      TARGET_X + Math.sin(elapsed * 0.09) * 0.08 * driftScale,
      targetY + Math.sin(elapsed * 0.13 + 0.7) * 0.05 * driftScale,
      TARGET_Z,
    )
    camera.lookAt(targetRef.current)
  })

  return null
}
