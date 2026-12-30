import { Canvas } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { QUALITY_SETTINGS } from '../config/quality'
import { CAMERA_FAR, CAMERA_FOV, CAMERA_NEAR } from '../config/view'
import { OceanScene } from './OceanScene'

/** Time the browser gets to bring back a lost graphics context. */
const RECOVERY_MS = 6_000

export function OceanCanvas({ onLost }: { onLost: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    let timer = 0
    const lost = (event: Event) => {
      // Without this the browser never tries to give the context back.
      event.preventDefault()
      timer = window.setTimeout(onLost, RECOVERY_MS)
    }
    const restored = () => window.clearTimeout(timer)
    element.addEventListener('webglcontextlost', lost)
    element.addEventListener('webglcontextrestored', restored)
    return () => {
      window.clearTimeout(timer)
      element.removeEventListener('webglcontextlost', lost)
      element.removeEventListener('webglcontextrestored', restored)
    }
  }, [onLost])

  return (
    <div aria-hidden="true" className="ocean-canvas">
      <Canvas
        ref={canvas}
        camera={{
          position: [0, 0, 6],
          fov: CAMERA_FOV,
          near: CAMERA_NEAR,
          far: CAMERA_FAR,
        }}
        dpr={[1, QUALITY_SETTINGS.medium.devicePixelRatioMax]}
        gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
        // The last pass turns colours into screen colours itself.
        linear
        shadows={false}
      >
        <OceanScene />
      </Canvas>
    </div>
  )
}
