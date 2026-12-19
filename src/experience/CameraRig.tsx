import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, Vector3 } from 'three'

interface CameraRigProps {
  reducedMotion: boolean
}

const BASE_X = 0
const BASE_Y = 0.1
const BASE_Z = 6
const TARGET_X = 0
const TARGET_Y = 0.85
const TARGET_Z = 0
const DAMP_LAMBDA = 1.4
const MAX_FRAME_DELTA = 0.1

export function CameraRig({ reducedMotion }: CameraRigProps) {
  const elapsedRef = useRef(0)
  const targetRef = useRef(new Vector3(TARGET_X, TARGET_Y, TARGET_Z))

  useFrame((state, delta) => {
    const camera = state.camera

    if (reducedMotion) {
      camera.position.set(BASE_X, BASE_Y, BASE_Z)
      targetRef.current.set(TARGET_X, TARGET_Y, TARGET_Z)
      camera.lookAt(targetRef.current)
      return
    }

    const safeDelta = Math.min(delta, MAX_FRAME_DELTA)
    elapsedRef.current += safeDelta

    const elapsed = elapsedRef.current
    const desiredX = BASE_X + Math.sin(elapsed * 0.11) * 0.14
    const desiredY = BASE_Y + Math.sin(elapsed * 0.17 + 1.3) * 0.08

    camera.position.x = MathUtils.damp(
      camera.position.x,
      desiredX,
      DAMP_LAMBDA,
      safeDelta,
    )
    camera.position.y = MathUtils.damp(
      camera.position.y,
      desiredY,
      DAMP_LAMBDA,
      safeDelta,
    )
    camera.position.z = MathUtils.damp(
      camera.position.z,
      BASE_Z,
      DAMP_LAMBDA,
      safeDelta,
    )

    targetRef.current.set(
      TARGET_X + Math.sin(elapsed * 0.09) * 0.08,
      TARGET_Y + Math.sin(elapsed * 0.13 + 0.7) * 0.05,
      TARGET_Z,
    )
    camera.lookAt(targetRef.current)
  })

  return null
}
