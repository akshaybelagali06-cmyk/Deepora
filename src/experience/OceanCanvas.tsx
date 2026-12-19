import { Canvas } from '@react-three/fiber'
import type { RootState } from '@react-three/fiber'
import { useCallback, useEffect, useRef, useState } from 'react'
import { QUALITY_SETTINGS } from '../config/quality'
import { useSceneTextures } from '../hooks/useSceneTextures'
import {
  detectInitialQualityTier,
  readBrowserQualityCapabilities,
} from '../lib/quality'
import type { QualityTier } from '../types/quality-tier'
import { OceanScene } from './OceanScene'

export function OceanCanvas() {
  const [qualityTier, setQualityTier] = useState<QualityTier>(() =>
    detectInitialQualityTier(readBrowserQualityCapabilities()),
  )
  const [contextLost, setContextLost] = useState(false)
  const { textures, status, retry } = useSceneTextures()
  const cleanupContextRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    return () => {
      cleanupContextRef.current?.()
      cleanupContextRef.current = null
    }
  }, [])

  const handleCanvasCreated = useCallback(({ gl }: RootState) => {
    const canvas = gl.domElement
    canvas.setAttribute('aria-hidden', 'true')
    canvas.tabIndex = -1

    const context = gl.getContext()
    const supportsHdrTargets = Boolean(
      context.getExtension('EXT_color_buffer_half_float') ||
      context.getExtension('EXT_color_buffer_float'),
    )

    if (!supportsHdrTargets) {
      const capabilities = readBrowserQualityCapabilities()
      setQualityTier(
        detectInitialQualityTier({
          ...capabilities,
          supportsHdrTargets: false,
        }),
      )
    }

    const handleContextLost = (event: Event) => {
      event.preventDefault()
      setContextLost(true)
    }

    const handleContextRestored = () => {
      setContextLost(false)
    }

    canvas.addEventListener('webglcontextlost', handleContextLost)
    canvas.addEventListener('webglcontextrestored', handleContextRestored)

    cleanupContextRef.current?.()
    cleanupContextRef.current = () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost)
      canvas.removeEventListener('webglcontextrestored', handleContextRestored)
    }
  }, [])

  return (
    <div className="ocean-canvas">
      <Canvas
        fallback={
          <div className="ocean-canvas__fallback" role="status">
            <p>3D rendering is unavailable in this browser.</p>
          </div>
        }
        camera={{ position: [0, 0.1, 6], fov: 50, near: 0.1, far: 1200 }}
        dpr={[1, QUALITY_SETTINGS[qualityTier].devicePixelRatioMax]}
        shadows={false}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        onCreated={handleCanvasCreated}
      >
        <OceanScene
          textures={textures}
          qualityTier={qualityTier}
          onTierChange={setQualityTier}
        />
      </Canvas>

      {status === 'error' ? (
        <div
          className="ocean-canvas__fallback ocean-canvas__fallback--overlay"
          role="alert"
        >
          <div className="ocean-canvas__fallback-content">
            <p>Underwater scene textures could not be loaded.</p>
            <button className="ocean-canvas__retry" type="button" onClick={retry}>
              Retry loading
            </button>
          </div>
        </div>
      ) : null}

      {contextLost ? (
        <div
          className="ocean-canvas__fallback ocean-canvas__fallback--overlay"
          role="status"
        >
          <p>3D rendering was interrupted. Reload the page to restore the scene.</p>
        </div>
      ) : null}
    </div>
  )
}
