import { Canvas } from '@react-three/fiber'
import { QUALITY_SETTINGS } from '../config/quality'
import { OceanScene } from './OceanScene'

export function OceanCanvas() {
  return (
    <div className="ocean-canvas">
      <Canvas
        fallback={
          <div className="ocean-canvas__fallback">
            3D rendering is unavailable in this browser.
          </div>
        }
        camera={{ position: [0, 0.1, 6], fov: 50, near: 0.1, far: 1200 }}
        dpr={[1, QUALITY_SETTINGS.medium.devicePixelRatioMax]}
        shadows={false}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      >
        <OceanScene />
      </Canvas>
    </div>
  )
}
