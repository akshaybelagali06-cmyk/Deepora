import {
  DepthTexture,
  Matrix4,
  NearestFilter,
  OrthographicCamera,
  UnsignedIntType,
  Vector3,
  WebGLRenderTarget,
} from 'three'
import type { PerspectiveCamera, WebGLRenderer } from 'three'
import { SUN_DIRECTION } from '../config/underwaterOptics'
import { shadowRoot, syncShadowCasters } from './shadowCasters'
import { world } from './world'

const BIAS = new Matrix4().set(
  0.5,
  0,
  0,
  0.5,
  0,
  0.5,
  0,
  0.5,
  0,
  0,
  0.5,
  0.5,
  0,
  0,
  0,
  1,
)
const SHADOW_EXTENT = 18
const SHADOW_DISTANCE = 36
const SHADOW_DEPTH = 80

export interface ShadowSystem {
  render: (camera: PerspectiveCamera, enabled: boolean) => void
  dispose: () => void
}

const center = new Vector3()
const forward = new Vector3()
const sunDirection = new Vector3(...SUN_DIRECTION).normalize()
const shadowMatrix = new Matrix4()

function disabledSystem(): ShadowSystem {
  return {
    render: () => {
      world.uShadowEnabled.value = 0
      world.uShadowStrength.value = 0
    },
    dispose: () => {
      world.uShadowMap.value = null
      world.uShadowEnabled.value = 0
      world.uShadowStrength.value = 0
    },
  }
}

export function createShadowSystem(gl: WebGLRenderer, size: number): ShadowSystem {
  if (size <= 0) return disabledSystem()

  const target = new WebGLRenderTarget(size, size, {
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    depthBuffer: true,
    stencilBuffer: false,
    generateMipmaps: false,
  })
  const depthTexture = new DepthTexture(size, size, UnsignedIntType)
  depthTexture.minFilter = NearestFilter
  depthTexture.magFilter = NearestFilter
  target.depthTexture = depthTexture

  const camera = new OrthographicCamera(
    -SHADOW_EXTENT,
    SHADOW_EXTENT,
    SHADOW_EXTENT,
    -SHADOW_EXTENT,
    1,
    SHADOW_DEPTH,
  )
  camera.updateProjectionMatrix()
  // Shadow proxies live on their own layer so they only enter this pass.
  camera.layers.set(3)

  return {
    render(mainCamera, enabled) {
      if (!enabled) {
        world.uShadowEnabled.value = 0
        world.uShadowStrength.value = 0
        return
      }
      mainCamera.getWorldDirection(forward)
      center.copy(mainCamera.position).addScaledVector(forward, 5.5)
      camera.position.copy(center).addScaledVector(sunDirection, SHADOW_DISTANCE)
      camera.lookAt(center)
      camera.updateMatrixWorld()
      shadowMatrix
        .copy(BIAS)
        .multiply(camera.projectionMatrix)
        .multiply(camera.matrixWorldInverse)

      world.uShadowMatrix.value.copy(shadowMatrix)
      world.uShadowMap.value = depthTexture
      world.uShadowTexel.value.set(1 / size, 1 / size)
      world.uShadowStrength.value = 1
      world.uShadowEnabled.value = 1

      syncShadowCasters()
      const autoClear = gl.autoClear
      gl.autoClear = false
      gl.setRenderTarget(target)
      // Only the depth map is read; the colour attachment is not written.
      gl.clear(false, true, false)
      gl.render(shadowRoot, camera)
      gl.autoClear = autoClear
    },
    dispose() {
      if (world.uShadowMap.value === depthTexture) {
        world.uShadowMap.value = null
      }
      target.depthTexture?.dispose()
      target.dispose()
      world.uShadowEnabled.value = 0
      world.uShadowStrength.value = 0
    },
  }
}
