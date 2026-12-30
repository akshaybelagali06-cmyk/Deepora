import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { DoubleSide, Vector2, Vector3 } from 'three'
import type { ShaderMaterial } from 'three'
import {
  SURFACE_CENTER_X,
  SURFACE_CENTER_Z,
  SURFACE_EDGE_EXPANSION,
  SURFACE_EXTENT,
  SURFACE_HEIGHT,
  SURFACE_SEGMENTS,
  SURFACE_SIZE,
  SUN_DIRECTION,
} from '../config/underwaterOptics'
import type { SceneTextures } from '../hooks/useSceneTextures'
import { createTokenColor } from '../lib/designTokens'
import {
  WATER_SURFACE_FRAGMENT_SHADER,
  WATER_SURFACE_VERTEX_SHADER,
} from './underwaterShaders'

interface WaterSurfaceProps {
  reducedMotion: boolean
  textures: SceneTextures
}

const MAX_FRAME_DELTA = 0.1

export function WaterSurface({ reducedMotion, textures }: WaterSurfaceProps) {
  const materialRef = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uCameraPosition: { value: new Vector3() },
      uSunDirection: { value: new Vector3(...SUN_DIRECTION).normalize() },
      uSurfaceCenter: { value: new Vector2(SURFACE_CENTER_X, SURFACE_CENTER_Z) },
      uSurfaceExtent: { value: SURFACE_EXTENT },
      uHalfSize: { value: SURFACE_SIZE / 2 },
      uEdgeExpansion: { value: SURFACE_EDGE_EXPANSION },
      uColorSurface: { value: createTokenColor('--color-depth-surface') },
      uColorDepth200: { value: createTokenColor('--color-depth-200m') },
      uColorDepth1000: { value: createTokenColor('--color-depth-1000m') },
      uColorDepth4000: { value: createTokenColor('--color-depth-4000m') },
      uColorHighlight: { value: createTokenColor('--color-text-primary') },
      uSurfaceNormal: { value: textures.surfaceNormal },
      uCausticsTile: { value: textures.causticsTile },
      uDetailNoise: { value: textures.detailNoise },
    }),
    [textures],
  )

  useFrame((state, delta) => {
    const material = materialRef.current

    if (!material) {
      return
    }

    const cameraUniform = material.uniforms.uCameraPosition as { value: Vector3 }
    cameraUniform.value.copy(state.camera.position)

    if (reducedMotion) {
      return
    }

    const timeUniform = material.uniforms.uTime as { value: number }
    timeUniform.value += Math.min(delta, MAX_FRAME_DELTA)
  })

  return (
    <mesh
      position={[SURFACE_CENTER_X, SURFACE_HEIGHT, SURFACE_CENTER_Z]}
      rotation={[-Math.PI / 2, 0, 0]}
      frustumCulled={false}
    >
      <planeGeometry
        args={[SURFACE_SIZE, SURFACE_SIZE, SURFACE_SEGMENTS, SURFACE_SEGMENTS]}
      />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={WATER_SURFACE_VERTEX_SHADER}
        fragmentShader={WATER_SURFACE_FRAGMENT_SHADER}
        side={DoubleSide}
        fog={false}
        toneMapped={false}
      />
    </mesh>
  )
}
