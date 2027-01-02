import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  Vector3,
} from 'three'
import { world } from './world'

// One shared pool of glowing drops for every animal that sheds light.
const COUNT = 260
export const GLOW_LIFE = 5

/** Recent light bursts, read by the local light pool without touching the GPU buffers. */
export interface GlowBurstLight {
  x: number
  y: number
  z: number
  start: number
  size: number
  color: Color
}
const MAX_BURSTS = 12
export const glowBursts: readonly GlowBurstLight[] = Array.from(
  { length: MAX_BURSTS },
  () => ({ x: -100, y: -100, z: -100, start: -100, size: 0, color: new Color() }),
)
let nextBurst = 0

const start = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4)
const drift = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4)
const tint = new InstancedBufferAttribute(new Float32Array(COUNT * 3), 3)
for (const attribute of [start, drift, tint]) attribute.setUsage(DynamicDrawUsage)
start.array.fill(-100)

let next = 0

export function emitGlow(at: Vector3, size: number, color: Color): void {
  const spread = size * 0.12
  const time = world.uTime.value
  start.setXYZW(next, at.x, at.y, at.z, time)
  drift.setXYZW(
    next,
    (Math.random() - 0.5) * spread,
    (Math.random() - 0.4) * spread,
    (Math.random() - 0.3) * spread,
    size * (0.008 + Math.random() * 0.02),
  )
  tint.setXYZ(next, color.r, color.g, color.b)
  for (const attribute of [start, drift, tint]) attribute.needsUpdate = true
  next = (next + 1) % COUNT
  const burst = glowBursts[nextBurst]
  burst.x = at.x
  burst.y = at.y
  burst.z = at.z
  burst.start = time
  burst.size = size
  burst.color.copy(color)
  nextBurst = (nextBurst + 1) % MAX_BURSTS
}

export function createGlowBurst(): Mesh<InstancedBufferGeometry, ShaderMaterial> {
  const geometry = new InstancedBufferGeometry()
  geometry.instanceCount = COUNT
  geometry.setAttribute(
    'position',
    new BufferAttribute(
      new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]),
      3,
    ),
  )
  geometry.setAttribute('aStart', start)
  geometry.setAttribute('aDrift', drift)
  geometry.setAttribute('aTint', tint)
  const material = new ShaderMaterial({
    uniforms: { uTime: world.uTime, uExtinction: world.uExtinction },
    vertexShader: `
      attribute vec4 aStart;
      attribute vec4 aDrift;
      attribute vec3 aTint;
      uniform float uTime;
      uniform vec3 uExtinction;
      varying vec2 vCorner;
      varying vec3 vLight;
      void main() {
        float age = (uTime - aStart.w) / ${GLOW_LIFE.toFixed(1)};
        vCorner = position.xy;
        // Thick mucus spreads fast at first, then hangs in the water.
        float spread = 1.0 - exp(-age * 5.0);
        vec3 at = aStart.xyz + aDrift.xyz * spread * 3.0;
        at.y += sin(uTime * 0.8 + aDrift.x * 90.0) * 0.01;
        vec4 view = viewMatrix * vec4(at, 1.0);
        float alive = step(0.0, age) * step(age, 1.0);
        view.xy += position.xy * aDrift.w * (0.7 + age) * alive;
        float twinkle = 0.65 + 0.35 * sin(uTime * 7.0 + aDrift.y * 300.0);
        vLight = aTint * alive * smoothstep(0.0, 0.03, age) * pow(1.0 - min(age, 1.0), 1.4) *
          twinkle * exp(-uExtinction * length(view.xyz)) * 1.6;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying vec2 vCorner;
      varying vec3 vLight;
      void main() {
        float r = length(vCorner);
        float core = smoothstep(1.0, 0.0, r);
        gl_FragColor = vec4(vLight * (core * core + 2.0 * pow(core, 8.0)), 0.0);
      }`,
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    blending: AdditiveBlending,
    toneMapped: false,
  })
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  return mesh
}
