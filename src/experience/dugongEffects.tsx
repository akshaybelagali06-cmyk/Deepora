import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import {
  AddEquation,
  CustomBlending,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  PlaneGeometry,
  ShaderMaterial,
  ZeroFactor,
} from 'three'
import { WATER_LIGHT_GLSL } from './creatureShaders'
import type { Living } from './living'
import { world } from './world'

const MOTE_COUNT = 72
const HAZE_COUNT = 4

const MOTE_VERTEX = `
attribute vec3 aOffset;
attribute vec4 aSeed;
uniform float uTime;
varying vec2 vUv;
varying float vGlow;
varying vec3 vWorld;
varying float vDistance;

void main() {
  float slow = 0.045 + 0.035 * aSeed.w;
  float phase = aSeed.x * 6.2831853;
  vec3 drift = vec3(
    sin(uTime * slow + phase) * 0.035,
    cos(uTime * slow * 0.83 + phase * 1.37) * 0.028,
    sin(uTime * slow * 0.71 + phase * 0.61) * 0.032
  );
  vec4 centre = modelMatrix * vec4(aOffset + drift, 1.0);
  float scale = length(modelMatrix[0].xyz);
  float size = mix(0.0022, 0.0072, aSeed.y * aSeed.y) * scale;
  vec4 view = viewMatrix * centre;
  view.xy += position.xy * size;
  vUv = uv;
  vGlow = 0.55 + 0.45 * aSeed.z;
  vWorld = centre.xyz;
  vDistance = -view.z;
  gl_Position = projectionMatrix * view;
}
`

const MOTE_FRAGMENT = `
${WATER_LIGHT_GLSL}
uniform float uFade;
varying vec2 vUv;
varying float vGlow;
varying vec3 vWorld;
varying float vDistance;

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;
  float body = smoothstep(1.0, 0.2, r);
  float core = exp(-r * r * 9.0);
  vec3 light = uDay * 0.5 + lampLight(vWorld) * 1.9;
  vec3 clear = exp(-uExtinction * vDistance);
  float alpha = (body * 0.35 + core * 0.85) * vGlow * uFade;
  gl_FragColor = vec4(light * clear * alpha, 0.0);
}
`

const HAZE_VERTEX = `
attribute vec3 aOffset;
attribute vec4 aSeed;
uniform float uTime;
varying vec2 vUv;
varying vec3 vWorld;
varying float vBody;
varying float vSeed;

void main() {
  float slow = 0.03 + 0.025 * aSeed.w;
  float phase = aSeed.x * 6.2831853;
  vec3 drift = vec3(
    sin(uTime * slow + phase) * 0.06,
    cos(uTime * slow * 0.8 + phase * 1.3) * 0.04,
    sin(uTime * slow * 0.7 + phase * 0.7) * 0.06
  );
  vec4 centre = modelMatrix * vec4(aOffset + drift, 1.0);
  float scale = length(modelMatrix[0].xyz);
  float size = mix(0.45, 0.75, aSeed.y) * scale;
  vec4 view = viewMatrix * centre;
  view.xy += position.xy * size;
  vUv = uv;
  vWorld = centre.xyz;
  vBody = 0.5 + 0.5 * aSeed.z;
  vSeed = aSeed.w;
  gl_Position = projectionMatrix * view;
}
`

const HAZE_FRAGMENT = `
${WATER_LIGHT_GLSL}
uniform sampler2D uDetailNoise;
uniform float uFade;
varying vec2 vUv;
varying vec3 vWorld;
varying float vBody;
varying float vSeed;

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;
  vec2 noiseUv = p * 0.28 + vec2(vSeed * 3.1, vSeed * 1.7) +
    vec2(uTime * 0.006, uTime * 0.004);
  float cloud = texture2D(uDetailNoise, noiseUv).r * 0.65 +
    texture2D(uDetailNoise, noiseUv * 2.1 - vec2(uTime * 0.004, 0.0)).g * 0.35;
  float soft = smoothstep(1.0, 0.25, r) * smoothstep(0.22, 0.78, cloud);
  vec3 lamp = lampLight(vWorld);
  vec3 light =
    (uWaterSide * 0.55 + uWaterUp * 0.45) * (uDay * 0.45 + lamp * 0.55) +
    lamp * 0.08;
  vec3 clear = exp(-uExtinction * distance(vWorld, cameraPosition));
  float alpha = soft * 0.09 * vBody * uFade;
  gl_FragColor = vec4(light * clear * alpha, 0.0);
}
`

function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ (state >>> 15), 1 | state)
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296
  }
}

function cloudOffsets(
  count: number,
  seed: number,
  stretch: readonly [number, number, number],
) {
  const random = seededRandom(seed)
  const offsets = new Float32Array(count * 3)
  for (let i = 0; i < count; i += 1) {
    let x: number
    let y: number
    let z: number
    do {
      x = random() * 2 - 1
      y = random() * 2 - 1
      z = random() * 2 - 1
    } while (x * x + y * y + z * z > 1 || x * x + y * y + z * z < 0.01)
    const shell = 0.45 + 0.55 * Math.cbrt(random())
    offsets[i * 3] = x * stretch[0] * shell
    offsets[i * 3 + 1] = y * stretch[1] * shell
    offsets[i * 3 + 2] = z * stretch[2] * shell
  }
  return offsets
}

function seedsFor(count: number, seed: number) {
  const random = seededRandom(seed)
  const seeds = new Float32Array(count * 4)
  for (let i = 0; i < seeds.length; i += 1) seeds[i] = random()
  return seeds
}

function createInstances(
  count: number,
  offsets: Float32Array,
  seeds: Float32Array,
  material: ShaderMaterial,
  order: number,
) {
  const quad = new PlaneGeometry(1, 1)
  const geometry = new InstancedBufferGeometry()
  geometry.setAttribute('position', quad.getAttribute('position'))
  geometry.setAttribute('uv', quad.getAttribute('uv'))
  geometry.setIndex(quad.getIndex())
  geometry.instanceCount = count
  geometry.setAttribute('aOffset', new InstancedBufferAttribute(offsets, 3))
  geometry.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 4))
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = order
  return mesh
}

function additiveMaterial(
  vertexShader: string,
  fragmentShader: string,
  fade: { value: number },
): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { ...world, uFade: fade },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
    side: DoubleSide,
    toneMapped: false,
  })
}

interface DugongCloud {
  group: Group
  setFade: (value: number) => void
  dispose: () => void
}

function createDugongCloud(): DugongCloud {
  const fade = { value: 1 }
  const moteMaterial = additiveMaterial(MOTE_VERTEX, MOTE_FRAGMENT, fade)
  const hazeMaterial = additiveMaterial(HAZE_VERTEX, HAZE_FRAGMENT, fade)
  const motes = createInstances(
    MOTE_COUNT,
    cloudOffsets(MOTE_COUNT, 0x5eed1, [0.95, 0.44, 0.5]),
    seedsFor(MOTE_COUNT, 0x5eed2),
    moteMaterial,
    1,
  )
  const haze = createInstances(
    HAZE_COUNT,
    cloudOffsets(HAZE_COUNT, 0x5eed3, [0.36, 0.14, 0.18]),
    seedsFor(HAZE_COUNT, 0x5eed4),
    hazeMaterial,
    2,
  )
  const group = new Group()
  group.add(motes, haze)
  return {
    group,
    setFade: (value) => {
      fade.value = value
    },
    dispose: () => {
      motes.geometry.dispose()
      haze.geometry.dispose()
      moteMaterial.dispose()
      hazeMaterial.dispose()
    },
  }
}

/** Suspended silt and soft haze that travel with the dugong and nothing else. */
export function DugongEffects({ living }: { living: Living }) {
  const cloudRef = useRef<DugongCloud | null>(null)

  useEffect(() => {
    const cloud = createDugongCloud()
    living.body.add(cloud.group)
    cloudRef.current = cloud
    return () => {
      living.body.remove(cloud.group)
      cloud.dispose()
      if (cloudRef.current === cloud) cloudRef.current = null
    }
  }, [living])

  useFrame(() => {
    cloudRef.current?.setFade(living.opacity())
  })

  return null
}
