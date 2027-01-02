import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { DoubleSide, Vector2, Vector3 } from 'three'
import type { Mesh, ShaderMaterial } from 'three'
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
import { world } from './world'
import {
  WATER_SURFACE_FRAGMENT_SHADER,
  WATER_SURFACE_VERTEX_SHADER,
} from './underwaterShaders'

interface WaterSurfaceProps {
  textures: SceneTextures
}

const HIDDEN_BELOW = 70

export function WaterSurface({ textures }: WaterSurfaceProps) {
  const meshRef = useRef<Mesh>(null)
  const materialRef = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(
    () => ({
      ...world,
      uTime: world.uTime,
      uExtinction: world.uExtinction,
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

  useFrame((state) => {
    const material = materialRef.current
    const mesh = meshRef.current

    if (!material || !mesh) {
      return
    }

    // Too deep to see it: skip the draw call.
    mesh.visible = state.camera.position.y > -HIDDEN_BELOW
    const cameraUniform = material.uniforms.uCameraPosition as { value: Vector3 }
    cameraUniform.value.copy(state.camera.position)
  })

  return (
    <mesh
      ref={meshRef}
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
