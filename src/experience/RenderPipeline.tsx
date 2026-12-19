import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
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
  RGBAFormat,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  UnsignedIntType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three'
import type { PerspectiveCamera, Texture, WebGLRenderer } from 'three'
import { SCENE_QUALITY_SETTINGS } from '../config/sceneQuality'
import {
  EXTINCTION_RGB,
  MAX_VOLUMETRIC_DISTANCE,
  SURFACE_HEIGHT,
  SUN_DIRECTION,
} from '../config/underwaterOptics'
import type { SceneTextures } from '../hooks/useSceneTextures'
import { createTokenColor } from '../lib/designTokens'
import { scrollToDepth } from '../lib/depth'
import {
  createDepthOpticsState,
  updateDepthOpticsState,
  type DepthOpticsState,
  type DepthStopColors,
} from '../lib/environmentOptics'
import { useExplorationStore } from '../stores/explorationStore'
import type { QualityTier } from '../types/quality-tier'
import {
  COMPOSITE_FRAGMENT_SHADER,
  VOLUMETRIC_FRAGMENT_SHADER,
} from './pipelineShaders'
import { dampSceneProgress, MAX_SCENE_FRAME_DELTA } from './sceneMotion'
import { FULLSCREEN_VERTEX_SHADER } from './underwaterShaders'

interface RenderPipelineProps {
  textures: SceneTextures
  qualityTier: QualityTier
  reducedMotion: boolean
}

const EXPOSURE = 1.0
const BACKGROUND_INTENSITY = 1.0
const VOLUMETRIC_INTENSITY = 0.18

type SharedUniforms = {
  uCameraWorld: { value: Matrix4 }
  uCameraPosition: { value: Vector3 }
  uTanHalfFov: { value: number }
  uAspect: { value: number }
  uNear: { value: number }
  uFar: { value: number }
  uSunDirection: { value: Vector3 }
  uExtinction: { value: Vector3 }
  uTime: { value: number }
  uColorSurface: { value: Color }
  uColorDepth200: { value: Color }
  uColorDepth1000: { value: Color }
  uDetailNoise: { value: Texture }
}

type VolumetricUniforms = SharedUniforms & {
  uSceneDepth: { value: Texture }
  uCausticsTile: { value: Texture }
  uSurfaceHeight: { value: number }
  uMaxDistance: { value: number }
  uStepCount: { value: number }
  uIntensity: { value: number }
  uShaftStrength: { value: number }
}

type CompositeUniforms = SharedUniforms & {
  uSceneColor: { value: Texture }
  uSceneDepth: { value: Texture }
  uVolumetric: { value: Texture }
  uWaterTopColor: { value: Color }
  uWaterHorizonColor: { value: Color }
  uWaterDeepColor: { value: Color }
  uExposure: { value: number }
  uBackgroundIntensity: { value: number }
  uSunStrength: { value: number }
  uShaftStrength: { value: number }
  uExtinctionScale: { value: number }
  uTurbidityStrength: { value: number }
  uVolumetricTexel: { value: Vector2 }
}

interface PipelineResources {
  sceneTarget: WebGLRenderTarget
  depthTexture: DepthTexture
  volumetricTarget: WebGLRenderTarget
  usesHdr: boolean
  hdrCapable: boolean
  width: number
  height: number
  volumetricScale: number
  passScene: Scene
  passCamera: OrthographicCamera
  passGeometry: PlaneGeometry
  passMesh: Mesh<PlaneGeometry, ShaderMaterial>
  volumetricMaterial: ShaderMaterial
  compositeMaterial: ShaderMaterial
  sharedUniforms: SharedUniforms
  volumetricUniforms: VolumetricUniforms
  compositeUniforms: CompositeUniforms
  palette: DepthStopColors
  optics: DepthOpticsState
  clearColorZero: Color
}

function supportsHdrTargets(gl: WebGLRenderer): boolean {
  const context = gl.getContext()
  return Boolean(
    context.getExtension('EXT_color_buffer_half_float') ||
    context.getExtension('EXT_color_buffer_float'),
  )
}

function createSceneTarget(
  width: number,
  height: number,
  useHdr: boolean,
): { target: WebGLRenderTarget; depthTexture: DepthTexture } {
  const depthTexture = new DepthTexture(width, height, UnsignedIntType)
  depthTexture.minFilter = NearestFilter
  depthTexture.magFilter = NearestFilter

  const target = new WebGLRenderTarget(width, height, {
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    format: RGBAFormat,
    type: useHdr ? HalfFloatType : UnsignedByteType,
    depthBuffer: true,
    stencilBuffer: false,
    generateMipmaps: false,
  })
  target.depthTexture = depthTexture

  return { target, depthTexture }
}

function createVolumetricTarget(
  width: number,
  height: number,
  useHdr: boolean,
): WebGLRenderTarget {
  return new WebGLRenderTarget(width, height, {
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    format: RGBAFormat,
    type: useHdr ? HalfFloatType : UnsignedByteType,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false,
  })
}

function volumetricSize(
  width: number,
  height: number,
  scale: number,
): [number, number] {
  return [
    Math.max(1, Math.round(width * scale)),
    Math.max(1, Math.round(height * scale)),
  ]
}

function bindTargetTextures(resources: PipelineResources): void {
  resources.volumetricUniforms.uSceneDepth.value = resources.depthTexture
  resources.compositeUniforms.uSceneColor.value = resources.sceneTarget.texture
  resources.compositeUniforms.uSceneDepth.value = resources.depthTexture
  resources.compositeUniforms.uVolumetric.value = resources.volumetricTarget.texture
  resources.compositeUniforms.uVolumetricTexel.value.set(
    1 / resources.volumetricTarget.width,
    1 / resources.volumetricTarget.height,
  )
}

function createResources(
  gl: WebGLRenderer,
  textures: SceneTextures,
  width: number,
  height: number,
  initialTier: QualityTier,
): PipelineResources {
  const hdrCapable = supportsHdrTargets(gl)
  const initialSettings = SCENE_QUALITY_SETTINGS[initialTier]
  const useHdr = initialSettings.hdrTarget && hdrCapable
  const scene = createSceneTarget(width, height, useHdr)
  const [volumetricWidth, volumetricHeight] = volumetricSize(
    width,
    height,
    initialSettings.volumetricResolutionScale,
  )
  const volumetricTarget = createVolumetricTarget(
    volumetricWidth,
    volumetricHeight,
    useHdr,
  )

  const palette: DepthStopColors = {
    surface: createTokenColor('--color-depth-surface'),
    depth200: createTokenColor('--color-depth-200m'),
    depth1000: createTokenColor('--color-depth-1000m'),
    depth4000: createTokenColor('--color-depth-4000m'),
    depth6000: createTokenColor('--color-depth-6000m'),
    depth10935: createTokenColor('--color-depth-10935m'),
    textMuted: createTokenColor('--color-text-muted'),
  }
  const optics = createDepthOpticsState(palette)

  const sharedUniforms: SharedUniforms = {
    uCameraWorld: { value: new Matrix4() },
    uCameraPosition: { value: new Vector3() },
    uTanHalfFov: { value: 0.5 },
    uAspect: { value: width / height },
    uNear: { value: 0.1 },
    uFar: { value: 1200 },
    uSunDirection: { value: new Vector3(...SUN_DIRECTION).normalize() },
    uExtinction: { value: new Vector3(...EXTINCTION_RGB) },
    uTime: { value: 0 },
    uColorSurface: { value: palette.surface },
    uColorDepth200: { value: palette.depth200 },
    uColorDepth1000: { value: palette.depth1000 },
    uDetailNoise: { value: textures.detailNoise },
  }

  const volumetricUniforms: VolumetricUniforms = {
    ...sharedUniforms,
    uSceneDepth: { value: scene.depthTexture },
    uCausticsTile: { value: textures.causticsTile },
    uSurfaceHeight: { value: SURFACE_HEIGHT },
    uMaxDistance: { value: MAX_VOLUMETRIC_DISTANCE },
    uStepCount: { value: initialSettings.volumetricSteps },
    uIntensity: { value: VOLUMETRIC_INTENSITY },
    uShaftStrength: { value: optics.shaftStrength },
  }

  const compositeUniforms: CompositeUniforms = {
    ...sharedUniforms,
    uSceneColor: { value: scene.target.texture },
    uSceneDepth: { value: scene.depthTexture },
    uVolumetric: { value: volumetricTarget.texture },
    uWaterTopColor: { value: optics.waterTopColor },
    uWaterHorizonColor: { value: optics.waterHorizonColor },
    uWaterDeepColor: { value: optics.waterDeepColor },
    uExposure: { value: EXPOSURE },
    uBackgroundIntensity: { value: BACKGROUND_INTENSITY },
    uSunStrength: { value: optics.sunStrength },
    uShaftStrength: { value: optics.shaftStrength },
    uExtinctionScale: { value: optics.extinctionScale },
    uTurbidityStrength: { value: optics.turbidityStrength },
    uVolumetricTexel: {
      value: new Vector2(1 / volumetricTarget.width, 1 / volumetricTarget.height),
    },
  }

  const volumetricMaterial = new ShaderMaterial({
    uniforms: volumetricUniforms,
    vertexShader: FULLSCREEN_VERTEX_SHADER,
    fragmentShader: VOLUMETRIC_FRAGMENT_SHADER,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })

  const compositeMaterial = new ShaderMaterial({
    uniforms: compositeUniforms,
    vertexShader: FULLSCREEN_VERTEX_SHADER,
    fragmentShader: COMPOSITE_FRAGMENT_SHADER,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })

  const passGeometry = new PlaneGeometry(2, 2)
  const passCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const passMesh = new Mesh(passGeometry, volumetricMaterial)
  passMesh.frustumCulled = false
  const passScene = new Scene()
  passScene.add(passMesh)

  return {
    sceneTarget: scene.target,
    depthTexture: scene.depthTexture,
    volumetricTarget,
    usesHdr: useHdr,
    hdrCapable,
    width,
    height,
    volumetricScale: initialSettings.volumetricResolutionScale,
    passScene,
    passCamera,
    passGeometry,
    passMesh,
    volumetricMaterial,
    compositeMaterial,
    sharedUniforms,
    volumetricUniforms,
    compositeUniforms,
    palette,
    optics,
    clearColorZero: new Color(0, 0, 0),
  }
}

function applyQualitySettings(resources: PipelineResources, tier: QualityTier): void {
  const settings = SCENE_QUALITY_SETTINGS[tier]
  const useHdr = settings.hdrTarget && resources.hdrCapable

  resources.volumetricUniforms.uStepCount.value = settings.volumetricSteps

  if (useHdr !== resources.usesHdr) {
    const previousScene = resources.sceneTarget
    const previousDepth = resources.depthTexture
    const previousVolumetric = resources.volumetricTarget

    const nextScene = createSceneTarget(resources.width, resources.height, useHdr)
    const [volumetricWidth, volumetricHeight] = volumetricSize(
      resources.width,
      resources.height,
      settings.volumetricResolutionScale,
    )

    resources.sceneTarget = nextScene.target
    resources.depthTexture = nextScene.depthTexture
    resources.volumetricTarget = createVolumetricTarget(
      volumetricWidth,
      volumetricHeight,
      useHdr,
    )
    resources.usesHdr = useHdr
    resources.volumetricScale = settings.volumetricResolutionScale

    previousScene.dispose()
    previousDepth.dispose()
    previousVolumetric.dispose()
    bindTargetTextures(resources)
    return
  }

  if (settings.volumetricResolutionScale !== resources.volumetricScale) {
    resources.volumetricScale = settings.volumetricResolutionScale
    const [volumetricWidth, volumetricHeight] = volumetricSize(
      resources.width,
      resources.height,
      resources.volumetricScale,
    )
    resources.volumetricTarget.setSize(volumetricWidth, volumetricHeight)
    bindTargetTextures(resources)
  }
}

function resizeResources(
  resources: PipelineResources,
  width: number,
  height: number,
): void {
  resources.width = width
  resources.height = height
  resources.sceneTarget.setSize(width, height)
  const [volumetricWidth, volumetricHeight] = volumetricSize(
    width,
    height,
    resources.volumetricScale,
  )
  resources.volumetricTarget.setSize(volumetricWidth, volumetricHeight)
  bindTargetTextures(resources)
}

function disposeResources(resources: PipelineResources): void {
  resources.sceneTarget.dispose()
  resources.depthTexture.dispose()
  resources.volumetricTarget.dispose()
  resources.passGeometry.dispose()
  resources.volumetricMaterial.dispose()
  resources.compositeMaterial.dispose()
}

export function RenderPipeline({
  textures,
  qualityTier,
  reducedMotion,
}: RenderPipelineProps) {
  const gl = useThree((state) => state.gl)
  const resourcesRef = useRef<PipelineResources | null>(null)
  const initialTierRef = useRef(qualityTier)
  const smoothedProgressRef = useRef(useExplorationStore.getState().progress)
  const timeRef = useRef(0)
  const drawingSize = useMemo(() => new Vector2(1, 1), [])

  useEffect(() => {
    const size = gl.getDrawingBufferSize(new Vector2())
    const resources = createResources(
      gl,
      textures,
      Math.max(1, Math.floor(size.x)),
      Math.max(1, Math.floor(size.y)),
      initialTierRef.current,
    )
    resourcesRef.current = resources

    return () => {
      resourcesRef.current = null
      disposeResources(resources)
    }
  }, [gl, textures])

  useEffect(() => {
    initialTierRef.current = qualityTier
    const resources = resourcesRef.current

    if (!resources) {
      return
    }

    applyQualitySettings(resources, qualityTier)
  }, [qualityTier])

  useFrame((state, delta) => {
    const resources = resourcesRef.current

    if (!resources) {
      return
    }

    const camera = state.camera as PerspectiveCamera

    if (!reducedMotion) {
      timeRef.current += Math.min(delta, MAX_SCENE_FRAME_DELTA)
    }

    gl.getDrawingBufferSize(drawingSize)
    const width = Math.max(1, Math.floor(drawingSize.x))
    const height = Math.max(1, Math.floor(drawingSize.y))

    if (width !== resources.width || height !== resources.height) {
      resizeResources(resources, width, height)
    }

    const smoothedProgress = dampSceneProgress(
      smoothedProgressRef.current,
      useExplorationStore.getState().progress,
      delta,
      reducedMotion,
    )
    smoothedProgressRef.current = smoothedProgress
    const depthMeters = scrollToDepth(smoothedProgress)

    updateDepthOpticsState(resources.optics, depthMeters, resources.palette)

    camera.updateMatrixWorld()
    const shared = resources.sharedUniforms
    shared.uCameraWorld.value.copy(camera.matrixWorld)
    shared.uCameraPosition.value.setFromMatrixPosition(camera.matrixWorld)
    shared.uTanHalfFov.value = Math.tan((camera.fov * Math.PI) / 360)
    shared.uAspect.value = width / height
    shared.uNear.value = camera.near
    shared.uFar.value = camera.far
    shared.uTime.value = timeRef.current

    resources.volumetricUniforms.uShaftStrength.value = resources.optics.shaftStrength
    resources.compositeUniforms.uSunStrength.value = resources.optics.sunStrength
    resources.compositeUniforms.uShaftStrength.value = resources.optics.shaftStrength
    resources.compositeUniforms.uExtinctionScale.value =
      resources.optics.extinctionScale
    resources.compositeUniforms.uTurbidityStrength.value =
      resources.optics.turbidityStrength

    // Clear offscreen scene target to transparent black so open-water snow
    // composites without adding ink radiance onto the background gradient.
    gl.setClearColor(resources.clearColorZero, 0)
    gl.setRenderTarget(resources.sceneTarget)
    gl.render(state.scene, camera)

    if (resources.optics.shaftStrength > 0.001) {
      resources.passMesh.material = resources.volumetricMaterial
      gl.setRenderTarget(resources.volumetricTarget)
      gl.render(resources.passScene, resources.passCamera)
    }

    gl.setClearColor(resources.palette.depth10935, 1)
    resources.passMesh.material = resources.compositeMaterial
    gl.setRenderTarget(null)
    gl.render(resources.passScene, resources.passCamera)
  }, 1)

  return null
}
