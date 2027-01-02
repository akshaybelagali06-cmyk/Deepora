import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import {
  Color,
  DepthTexture,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  UnsignedIntType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three'
import type { IUniform, PerspectiveCamera, WebGLRenderer } from 'three'
import { SCENE_QUALITY_SETTINGS } from '../config/sceneQuality'
import {
  EXTINCTION_RGB,
  MAX_VOLUMETRIC_DISTANCE,
  SURFACE_HEIGHT,
  SUN_DIRECTION,
} from '../config/underwaterOptics'
import type { SceneTextures } from '../hooks/useSceneTextures'
import { createTokenColor } from '../lib/designTokens'
import { shaftsWeightAt } from '../lib/underwaterEffects'
import type { QualityTier } from '../types/quality-tier'
import { updateLocalLights } from './localLights'
import {
  BLOOM_FRAGMENT_SHADER,
  COMPOSITE_FRAGMENT_SHADER,
  REFRACTION_COPY_FRAGMENT_SHADER,
  VOLUMETRIC_FRAGMENT_SHADER,
} from './pipelineShaders'
import { createShadowSystem } from './shadowPass'
import { FULLSCREEN_VERTEX_SHADER } from './underwaterShaders'
import { stage, world } from './world'

const EXPOSURE = 1.12
const VOLUMETRIC_INTENSITY = 0.065
const BLOOM_SCALE = 0.25
const BLACK = new Color(0, 0, 0)

function supportsHdrTargets(gl: WebGLRenderer): boolean {
  const context = gl.getContext()
  return Boolean(
    context.getExtension('EXT_color_buffer_half_float') ||
    context.getExtension('EXT_color_buffer_float'),
  )
}

function createTarget(hdr: boolean, samples = 0, depth = false): WebGLRenderTarget {
  const target = new WebGLRenderTarget(1, 1, {
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    type: hdr ? HalfFloatType : UnsignedByteType,
    depthBuffer: depth,
    generateMipmaps: false,
    samples,
  })
  if (depth) {
    const texture = new DepthTexture(1, 1, UnsignedIntType)
    texture.minFilter = NearestFilter
    texture.magFilter = NearestFilter
    target.depthTexture = texture
  }
  return target
}

function createPass(uniforms: Record<string, IUniform>, fragmentShader: string) {
  return new ShaderMaterial({
    uniforms,
    vertexShader: FULLSCREEN_VERTEX_SHADER,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })
}

function createPipeline(gl: WebGLRenderer, textures: SceneTextures, tier: QualityTier) {
  const settings = SCENE_QUALITY_SETTINGS[tier]
  const hdr = settings.hdrTarget && supportsHdrTargets(gl)
  const sceneTarget = createTarget(hdr, settings.samples, true)
  const volumetricTarget = createTarget(hdr)
  const bloomA = createTarget(hdr)
  const bloomB = createTarget(hdr)
  const refractionTarget = settings.refraction ? createTarget(hdr) : null
  const shadowSystem = createShadowSystem(gl, settings.shadowMapSize)

  world.uNoiseOctaves.value = settings.noiseOctaves
  world.uCausticSamples.value = settings.causticSamples
  world.uReflectionSamples.value = settings.reflectionSamples
  world.uShadowTaps.value = Math.max(1, settings.shadowTaps)
  // The copy is filled after the first scene draw, so refraction starts off.
  world.uRefractionStrength.value = 0
  world.uRefractionMap.value = refractionTarget?.texture ?? null

  const shared = {
    uCameraWorld: { value: new Matrix4() },
    uCameraPosition: { value: new Vector3() },
    uTanHalfFov: { value: 0.5 },
    uAspect: { value: 1 },
    uShafts: { value: 1 },
    uSunDirection: { value: new Vector3(...SUN_DIRECTION).normalize() },
    uTime: world.uTime,
    uNoiseOctaves: world.uNoiseOctaves,
    uColorSurface: { value: createTokenColor('--color-depth-surface') },
    uColorDepth200: { value: createTokenColor('--color-depth-200m') },
  }
  const volumetric = createPass(
    {
      ...shared,
      uExtinction: { value: new Vector3(...EXTINCTION_RGB) },
      uSceneDepth: { value: sceneTarget.depthTexture },
      uDetailNoise: { value: textures.detailNoise },
      uNear: { value: 0.1 },
      uFar: { value: 1_000 },
      uSurfaceHeight: { value: SURFACE_HEIGHT },
      uMaxDistance: { value: MAX_VOLUMETRIC_DISTANCE },
      uStepCount: { value: settings.volumetricSteps },
      uIntensity: { value: VOLUMETRIC_INTENSITY },
    },
    VOLUMETRIC_FRAGMENT_SHADER,
  )
  const bloom = createPass(
    {
      uSource: { value: sceneTarget.texture },
      uStep: { value: new Vector2() },
      uThreshold: { value: 0 },
    },
    BLOOM_FRAGMENT_SHADER,
  )
  const copyMaterial = createPass(
    {
      uSceneColor: { value: sceneTarget.texture },
      uSceneDepth: { value: sceneTarget.depthTexture },
      uNear: { value: 0.1 },
      uFar: { value: 1_000 },
    },
    REFRACTION_COPY_FRAGMENT_SHADER,
  )
  const composite = createPass(
    {
      ...shared,
      uWaterTint: world.uWaterTint,
      uLampDirection: world.uLampDirection,
      uLampPower: world.uLampPower,
      uColorDepth1000: { value: createTokenColor('--color-depth-1000m') },
      uColorDepth4000: { value: createTokenColor('--color-depth-4000m') },
      uColorDepth6000: { value: createTokenColor('--color-depth-6000m') },
      uColorInk: { value: createTokenColor('--color-ocean-ink') },
      uSceneColor: { value: sceneTarget.texture },
      uVolumetric: { value: volumetricTarget.texture },
      uBloom: { value: bloomA.texture },
      uBloomStrength: { value: 0 },
      uExposure: { value: EXPOSURE },
      uVolumetricTexel: { value: new Vector2() },
    },
    COMPOSITE_FRAGMENT_SHADER,
  )

  const quad = new Mesh(new PlaneGeometry(2, 2), composite)
  quad.frustumCulled = false
  const passScene = new Scene().add(quad)
  const passCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const size = new Vector2()
  let width = 0
  let height = 0

  function draw(material: ShaderMaterial, target: WebGLRenderTarget | null) {
    quad.material = material
    gl.setRenderTarget(target)
    gl.render(passScene, passCamera)
  }

  function clear(target: WebGLRenderTarget) {
    gl.setRenderTarget(target)
    gl.clear()
  }

  return {
    render(scene: Scene, camera: PerspectiveCamera) {
      gl.getDrawingBufferSize(size)
      const w = Math.max(1, Math.floor(size.x))
      const h = Math.max(1, Math.floor(size.y))
      if (w !== width || h !== height) {
        width = w
        height = h
        const part = (value: number, scale: number) =>
          Math.max(1, Math.round(value * scale))
        sceneTarget.setSize(w, h)
        const scale = settings.volumetricResolutionScale
        volumetricTarget.setSize(part(w, scale), part(h, scale))
        for (const target of [bloomA, bloomB]) {
          target.setSize(part(w, BLOOM_SCALE), part(h, BLOOM_SCALE))
        }
        if (refractionTarget) {
          const refractionScale = settings.refractionScale
          refractionTarget.setSize(part(w, refractionScale), part(h, refractionScale))
        }
        composite.uniforms.uVolumetricTexel.value.set(
          1 / volumetricTarget.width,
          1 / volumetricTarget.height,
        )
      }

      shared.uCameraWorld.value.copy(camera.matrixWorld)
      shared.uCameraPosition.value.setFromMatrixPosition(camera.matrixWorld)
      shared.uTanHalfFov.value = Math.tan((camera.fov * Math.PI) / 360)
      shared.uAspect.value = w / h
      world.uResolution.value.set(w, h)
      const elements = camera.matrixWorld.elements
      world.uCameraRight.value.set(elements[0], elements[1], elements[2])
      world.uCameraUp.value.set(elements[4], elements[5], elements[6])
      volumetric.uniforms.uNear.value = camera.near
      volumetric.uniforms.uFar.value = camera.far
      const shafts = shaftsWeightAt(stage.depthM)
      shared.uShafts.value = shafts
      updateLocalLights(
        camera.position.x,
        camera.position.y,
        camera.position.z,
        settings.localLightCount,
      )
      const shadowActive =
        settings.shadowMapSize > 0 && world.uEffectWeights.value.y > 0.001
      shadowSystem.render(camera, shadowActive)

      gl.setClearColor(BLACK, 0)
      gl.setRenderTarget(sceneTarget)
      gl.render(scene, camera)

      // Screen-space refraction reads the previous frame's resolved scene and
      // depth. That keeps the scene to one MSAA pass while distortion stays
      // within a frame of the background it bends.
      if (refractionTarget) {
        copyMaterial.uniforms.uNear.value = camera.near
        copyMaterial.uniforms.uFar.value = camera.far
        draw(copyMaterial, refractionTarget)
        world.uRefractionStrength.value = 1
      }

      if (shafts > 0) draw(volumetric, volumetricTarget)
      else clear(volumetricTarget)

      // Near the surface everything is bright; bloom belongs to lights in the dark.
      const strength = settings.bloom ? Math.min(stage.depthM / 500, 1) * 0.55 : 0
      composite.uniforms.uBloomStrength.value = strength
      if (strength > 0.02) {
        const { uSource, uStep, uThreshold } = bloom.uniforms
        uSource.value = sceneTarget.texture
        uThreshold.value = 0.32
        uStep.value.set(1 / bloomA.width, 0)
        draw(bloom, bloomB)
        uSource.value = bloomB.texture
        uThreshold.value = 0
        uStep.value.set(0, 1 / bloomA.height)
        draw(bloom, bloomA)
      }
      draw(composite, null)
    },
    dispose() {
      if (world.uRefractionMap.value === refractionTarget?.texture) {
        world.uRefractionMap.value = null
        world.uRefractionStrength.value = 0
      }
      shadowSystem.dispose()
      sceneTarget.depthTexture?.dispose()
      refractionTarget?.dispose()
      for (const target of [sceneTarget, volumetricTarget, bloomA, bloomB]) {
        target.dispose()
      }
      for (const material of [volumetric, bloom, copyMaterial, composite]) {
        material.dispose()
      }
      quad.geometry.dispose()
    },
  }
}

export function RenderPipeline({
  textures,
  qualityTier,
}: {
  textures: SceneTextures
  qualityTier: QualityTier
}) {
  const gl = useThree((state) => state.gl)
  const pipeline = useMemo(
    () => createPipeline(gl, textures, qualityTier),
    [gl, textures, qualityTier],
  )
  useEffect(() => () => pipeline.dispose(), [pipeline])

  useFrame((state) => {
    pipeline.render(state.scene, state.camera as PerspectiveCamera)
  }, 1)

  return null
}
