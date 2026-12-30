import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, DoubleSide, Vector3 } from 'three'
import type { ShaderMaterial } from 'three'
import { QUALITY_SETTINGS } from '../config/quality'
import { EXTINCTION_RGB, SURFACE_HEIGHT } from '../config/underwaterOptics'
import type { SceneTextures } from '../hooks/useSceneTextures'
import { createTokenColor } from '../lib/designTokens'
import {
  MARINE_SNOW_FRAGMENT_SHADER,
  MARINE_SNOW_VERTEX_SHADER,
} from './underwaterShaders'

interface MarineSnowProps {
  reducedMotion: boolean
  particleCount: number
  textures: SceneTextures
}

const MAX_PARTICLE_COUNT = QUALITY_SETTINGS.high.particleCount
const BOX_SIZE: [number, number, number] = [26, 20, 26]
const MAX_FRAME_DELTA = 0.1
const SNOW_OPACITY = 0.8
const CLUSTER_COUNT = 16
const CLUSTER_FRACTION = 0.32

const QUAD_POSITIONS = new Float32Array([
  -0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0,
])

function createSeededRandom(seed: number): () => number {
  let state = seed

  return () => {
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ (state >>> 15), 1 | state)
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296
  }
}

function wrapBox(value: number, size: number): number {
  const wrapped = value % size
  return wrapped < 0 ? wrapped + size : wrapped
}

function createSnowBuffers(count: number) {
  const random = createSeededRandom(0x51f15e)
  const offsets = new Float32Array(count * 3)
  const seeds = new Float32Array(count * 4)
  const clusters = new Float32Array(CLUSTER_COUNT * 3)

  for (let cluster = 0; cluster < CLUSTER_COUNT; cluster += 1) {
    const base = cluster * 3
    clusters[base] = random() * BOX_SIZE[0]
    clusters[base + 1] = random() * BOX_SIZE[1]
    clusters[base + 2] = random() * BOX_SIZE[2]
  }

  for (let index = 0; index < count; index += 1) {
    let x: number
    let y: number
    let z: number

    if (random() < CLUSTER_FRACTION) {
      const clusterBase = Math.floor(random() * CLUSTER_COUNT) * 3
      const angle = random() * Math.PI * 2
      const radius = Math.pow(random(), 0.65) * (1.4 + random() * 2.2)
      x = clusters[clusterBase] + Math.cos(angle) * radius
      y = clusters[clusterBase + 1] + Math.sin(angle) * radius * 0.8
      z = clusters[clusterBase + 2] + Math.sin(angle + 1.7) * radius
    } else {
      x = random() * BOX_SIZE[0]
      y = random() * BOX_SIZE[1]
      z = random() * BOX_SIZE[2]
    }

    const offset = index * 3
    offsets[offset] = wrapBox(x, BOX_SIZE[0])
    offsets[offset + 1] = wrapBox(y, BOX_SIZE[1])
    offsets[offset + 2] = wrapBox(z, BOX_SIZE[2])

    const seedOffset = index * 4
    seeds[seedOffset] = random()
    seeds[seedOffset + 1] = random()
    seeds[seedOffset + 2] = random()
    seeds[seedOffset + 3] = random()
  }

  return { offsets, seeds }
}

export function MarineSnow({
  reducedMotion,
  particleCount,
  textures,
}: MarineSnowProps) {
  const materialRef = useRef<ShaderMaterial>(null)
  const clampedCount = Math.min(particleCount, MAX_PARTICLE_COUNT)
  const buffers = useMemo(() => createSnowBuffers(MAX_PARTICLE_COUNT), [])
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uCameraPosition: { value: new Vector3() },
      uBoxSize: { value: new Vector3(...BOX_SIZE) },
      uExtinction: { value: new Vector3(...EXTINCTION_RGB) },
      uLightColor: { value: createTokenColor('--color-text-primary') },
      uSurfaceHeight: { value: SURFACE_HEIGHT },
      uSnowOpacity: { value: SNOW_OPACITY },
      uDetailNoise: { value: textures.detailNoise },
      uSnowAtlas: { value: textures.snowAtlas },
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
    <mesh frustumCulled={false} renderOrder={1}>
      <instancedBufferGeometry instanceCount={clampedCount}>
        <bufferAttribute attach="attributes-position" args={[QUAD_POSITIONS, 3]} />
        <instancedBufferAttribute
          attach="attributes-aOffset"
          args={[buffers.offsets, 3]}
        />
        <instancedBufferAttribute attach="attributes-aSeed" args={[buffers.seeds, 4]} />
      </instancedBufferGeometry>
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={MARINE_SNOW_VERTEX_SHADER}
        fragmentShader={MARINE_SNOW_FRAGMENT_SHADER}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        side={DoubleSide}
        fog={false}
        toneMapped={false}
      />
    </mesh>
  )
}
