import { DoubleSide, InstancedMesh, Mesh, Scene, ShaderMaterial } from 'three'
import type { BufferGeometry, Object3D } from 'three'
import { CREATURE_VERTEX_SHADER } from './creatureShaders'
import type { ActorUniforms } from './creatureMaterial'
import { world } from './world'

type Skin = ShaderMaterial | ShaderMaterial[]
type CastMesh = Mesh<BufferGeometry, Skin> | InstancedMesh<BufferGeometry, Skin>

interface ShadowEntry {
  source: CastMesh
  proxy: CastMesh
  disposeProxy: () => void
}

const entries = new Map<object, ShadowEntry>()
export const shadowRoot = new Scene()

const STATIC_VERTEX = `
attribute vec4 aLook;
varying float vEdge;
void main() {
  vEdge = aLook.y;
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`

const STATIC_FRAGMENT = `
varying float vEdge;
void main() {
  float grit = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
  if (vEdge < 0.02 + 0.3 * grit) discard;
  gl_FragColor = vec4(1.0);
}
`

const staticMaterial = new ShaderMaterial({
  vertexShader: STATIC_VERTEX,
  fragmentShader: STATIC_FRAGMENT,
  side: DoubleSide,
  depthTest: true,
  depthWrite: true,
  toneMapped: false,
})
staticMaterial.colorWrite = false

function createProxy(source: CastMesh, material: ShaderMaterial): CastMesh {
  if ('isInstancedMesh' in source) {
    const proxy = new InstancedMesh(source.geometry, material, source.count)
    proxy.instanceMatrix.copy(source.instanceMatrix)
    proxy.instanceMatrix.needsUpdate = true
    proxy.frustumCulled = false
    return proxy
  }
  const proxy = new Mesh(source.geometry, material)
  proxy.frustumCulled = false
  return proxy
}

function register(
  source: CastMesh,
  material: ShaderMaterial,
  disposeMaterial: () => void,
) {
  const proxy = createProxy(source, material)
  proxy.matrixAutoUpdate = false
  proxy.layers.set(3)
  shadowRoot.add(proxy)
  const entry: ShadowEntry = {
    source,
    proxy,
    disposeProxy: () => {
      shadowRoot.remove(proxy)
      // Instanced proxies own their instance buffer; release it with the proxy.
      if ('isInstancedMesh' in proxy) proxy.dispose()
      disposeMaterial()
    },
  }
  entries.set(source, entry)
  return () => {
    if (entries.get(source) === entry) entries.delete(source)
    entry.disposeProxy()
  }
}

/** Sun shadow caster for ground and props, sharing the source geometry. */
export function addStaticShadow(source: CastMesh): () => void {
  return register(source, staticMaterial, () => {})
}

/** Sun shadow caster for an animated animal, sharing actor uniforms. */
export function addCreatureShadow(
  source: CastMesh,
  uniforms: ActorUniforms,
): () => void {
  const defines: Record<string, string> = {}
  if (source.geometry.getAttribute('aPose')) defines.HAS_POSE = ''
  const material = new ShaderMaterial({
    defines,
    uniforms: { ...world, ...uniforms },
    vertexShader: CREATURE_VERTEX_SHADER,
    fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
    side: DoubleSide,
    depthTest: true,
    depthWrite: true,
    toneMapped: false,
  })
  material.colorWrite = false
  return register(source, material, () => material.dispose())
}

function visibleInScene(object: Object3D): boolean {
  for (let node: Object3D | null = object; node; node = node.parent) {
    if (!node.visible) return false
  }
  return true
}

function fadeOf(material: Skin): number {
  const first = Array.isArray(material) ? material[0] : material
  const fade = first.uniforms.uFade
  return fade ? fade.value : 1
}

export function syncShadowCasters(): void {
  for (const entry of entries.values()) {
    const { source, proxy } = entry
    proxy.visible = visibleInScene(source) && fadeOf(source.material) > 0.02
    if (!proxy.visible) continue
    source.updateWorldMatrix(true, false)
    proxy.matrix.copy(source.matrixWorld)
    proxy.matrixWorldNeedsUpdate = true
  }
}
