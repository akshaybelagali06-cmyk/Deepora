import {
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from 'three'
import { WATER_LIGHT_GLSL } from './creatureShaders'
import { world } from './world'

const VERTEX = `
attribute vec4 aSeed;
uniform float uTime;
uniform float uSize;
varying vec2 vUv;
varying float vAge;
varying vec3 vWorld;
varying float vSpin;

void main() {
  vUv = uv * 2.0 - 1.0;
  vec3 center = modelMatrix[3].xyz;
#ifdef BUBBLES
  float age = fract(aSeed.x + uTime * (0.10 + 0.05 * aSeed.w));
  float size = uSize * mix(0.012, 0.05, aSeed.y * aSeed.y) * (0.8 + 0.5 * age);
  float wobble = uTime * (2.0 + aSeed.z * 2.0) + aSeed.x * 40.0;
  center.x += uSize * ((aSeed.z - 0.5) * (0.2 + 0.9 * age) + 0.06 * sin(wobble));
  center.z += uSize * ((aSeed.w - 0.5) * (0.2 + 0.9 * age) + 0.06 * cos(wobble * 0.8));
  center.y += uSize * 5.0 * age;
#else
  float age = fract(aSeed.x + uTime * 0.11);
  float size = uSize * mix(0.1, 0.62, pow(age, 0.75)) * (0.75 + 0.5 * aSeed.y);
  float curl = aSeed.z * 6.28 + age * 4.0 + uTime * 0.12;
  center.x += uSize * (cos(curl) * 0.34 * age + 0.75 * age * age);
  center.z += uSize * sin(curl) * 0.3 * age;
  center.y += uSize * 3.6 * pow(age, 0.82);
#endif
  vAge = age;
  vSpin = aSeed.w * 6.28 + age * (aSeed.z - 0.5) * 5.0;
  vec4 view = viewMatrix * vec4(center, 1.0);
  view.xy += position.xy * 2.0 * size;
  vWorld = center;
  gl_Position = projectionMatrix * view;
}
`

const FRAGMENT = `
${WATER_LIGHT_GLSL}
uniform sampler2D uDetailNoise;
uniform float uFade;
varying vec2 vUv;
varying float vAge;
varying vec3 vWorld;
varying float vSpin;

void main() {
  float r = length(vUv);
  if (r > 1.0) discard;
  vec3 lamp = lampLight(vWorld);
#ifdef BUBBLES
  // A thin bright skin, a dark middle and one spark of light from above.
  float skin = smoothstep(0.62, 0.95, r) * smoothstep(1.0, 0.94, r);
  float spark = smoothstep(0.3, 0.05, length(vUv - vec2(-0.3, 0.42)));
  vec3 color = (uDay + lamp) * (0.75 * skin * (0.5 + 0.5 * vUv.y) + 0.9 * spark + 0.05);
  float alpha = (0.55 * skin + 0.8 * spark + 0.06);
#else
  float s = sin(vSpin);
  float c = cos(vSpin);
  vec2 q = mat2(c, s, -s, c) * vUv;
  float body = texture2D(uDetailNoise, q * 0.34 + vSpin).r * 0.65 +
    texture2D(uDetailNoise, q * 0.9 - vSpin).g * 0.35;
  float alpha = smoothstep(1.0, 0.25, r) * smoothstep(0.28, 0.62, body) *
    smoothstep(0.0, 0.06, vAge) * smoothstep(1.0, 0.45, vAge) * 0.75;
  // Puffs are lit on the side that faces the lamp.
  float relief = 0.45 + 0.55 * clamp(q.y * 0.4 + (body - 0.45) * 2.2 + 0.4, 0.0, 1.0);
  vec3 color = 0.34 * relief * (lamp + uDay);
#endif
  vec3 clear = exp(-uExtinction * distance(vWorld, cameraPosition));
  alpha *= uFade;
  gl_FragColor = vec4(color * clear * alpha, alpha * dot(clear, vec3(0.3333)));
}
`

const COUNT = { smoke: 90, bubbles: 46 }

/** Smoke or bubbles that rise by themselves: the whole path runs on the GPU. */
export function createPlume(kind: 'smoke' | 'bubbles', at: Vector3, size: number) {
  const quad = new PlaneGeometry(1, 1)
  const geometry = new InstancedBufferGeometry()
  geometry.setAttribute('position', quad.getAttribute('position'))
  geometry.setAttribute('uv', quad.getAttribute('uv'))
  geometry.setIndex(quad.getIndex())
  geometry.instanceCount = COUNT[kind]
  geometry.setAttribute(
    'aSeed',
    new InstancedBufferAttribute(
      Float32Array.from({ length: COUNT[kind] * 4 }, (_, i) =>
        i % 4 === 0 ? i / 4 / COUNT[kind] : Math.random(),
      ),
      4,
    ),
  )
  const material = new ShaderMaterial({
    defines: kind === 'bubbles' ? { BUBBLES: '' } : {},
    uniforms: { ...world, uSize: { value: size }, uFade: { value: 0 } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    toneMapped: false,
  })
  const mesh = new Mesh(geometry, material)
  mesh.position.copy(at)
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  return mesh
}
