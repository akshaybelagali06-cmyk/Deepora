import { Canvas } from '@react-three/fiber'

export function OceanCanvas() {
  return (
    <div className="ocean-canvas">
      <Canvas
        fallback={
          <div className="ocean-canvas__fallback">
            3D rendering is unavailable in this browser.
          </div>
        }
      />
    </div>
  )
}
