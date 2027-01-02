import { SNOW_ATLAS_GRID } from '../config/underwaterOptics'
import { WATER_LIGHT_GLSL } from './creatureShaders'
import { PROCEDURAL_NOISE_GLSL } from './proceduralNoise'

export const FULLSCREEN_VERTEX_SHADER = `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

export const COMMON_GLSL = `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float linearizeDepth(float depth, float nearPlane, float farPlane) {
  float z = depth * 2.0 - 1.0;
  return (2.0 * nearPlane * farPlane) /
    (farPlane + nearPlane - z * (farPlane - nearPlane));
}

vec3 acesToneMap(vec3 color) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((color * (a * color + b)) / (color * (c * color + d) + e), 0.0, 1.0);
}

vec3 linearToSrgb(vec3 color) {
  vec3 low = color * 12.92;
  vec3 high = 1.055 * pow(max(color, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
  return mix(low, high, step(vec3(0.0031308), color));
}
`

// The caustic bake is a single periodic tile, so scrolling two differently
// scaled layers past each other evolves the pattern without frame blending.
export const CAUSTICS_GLSL = `
uniform sampler2D uCausticsTile;

float sampleCaustics(vec2 uv) {
  return texture2D(uCausticsTile, uv).r;
}
`

export const WATER_SURFACE_VERTEX_SHADER = `
uniform float uTime;
uniform vec2 uSurfaceCenter;
uniform float uSurfaceExtent;
uniform float uHalfSize;
uniform float uEdgeExpansion;
varying vec3 vWorldPosition;
varying vec3 vBaseNormal;

// Returns (height, dHeight/dx, dHeight/dz) for one directional swell component.
vec3 waveComponent(
  vec2 p,
  vec2 direction,
  float frequency,
  float speed,
  float amplitude,
  float phase,
  float time
) {
  float angle = dot(p, direction) * frequency + time * speed + phase;
  float wave = sin(angle) * amplitude;
  float slope = cos(angle) * amplitude * frequency;
  return vec3(wave, slope * direction.x, slope * direction.y);
}

void main() {
  vec2 unit = position.xy / uHalfSize;
  vec2 mapped = sign(unit) * pow(abs(unit), vec2(uEdgeExpansion)) * uSurfaceExtent;
  vec2 worldXZ = vec2(mapped.x, -mapped.y) + uSurfaceCenter;

  vec3 swellA = waveComponent(worldXZ, vec2(0.86, 0.5), 0.16, 0.42, 0.30, 0.0, uTime);
  vec3 swellB = waveComponent(worldXZ, vec2(-0.5, 0.87), 0.24, 0.36, 0.20, 1.7, uTime);
  vec3 swellC = waveComponent(worldXZ, vec2(0.35, -0.94), 0.33, 0.5, 0.12, 4.1, uTime);
  vec3 ripple = waveComponent(worldXZ, vec2(0.7, 0.72), 0.55, 0.68, 0.055, 0.6, uTime);

  float height = swellA.x + swellB.x + swellC.x + ripple.x;
  float dhdx = swellA.y + swellB.y + swellC.y + ripple.y;
  float dhdz = swellA.z + swellB.z + swellC.z + ripple.z;

  vec3 displaced = vec3(mapped.x, mapped.y, height);
  vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);

  vWorldPosition = worldPosition.xyz;
  vBaseNormal = normalize(vec3(-dhdx, 1.0, -dhdz));
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`

export const WATER_SURFACE_FRAGMENT_SHADER = `
uniform float uTime;
uniform vec3 uCameraPosition;
uniform vec3 uExtinction;
uniform vec3 uSunDirection;
uniform vec3 uColorSurface;
uniform vec3 uColorDepth200;
uniform vec3 uColorDepth1000;
uniform vec3 uColorDepth4000;
uniform vec3 uColorHighlight;
uniform sampler2D uSurfaceNormal;
uniform sampler2D uDetailNoise;
uniform vec4 uEffectWeights;
uniform float uNoiseOctaves;
uniform float uCausticSamples;
varying vec3 vWorldPosition;
varying vec3 vBaseNormal;
${CAUSTICS_GLSL}
${PROCEDURAL_NOISE_GLSL}

void main() {
  vec2 p = vWorldPosition.xz;
  vec3 baseNormal = normalize(vBaseNormal);

  vec3 normalA = texture2D(
    uSurfaceNormal,
    p * 0.11 + vec2(uTime * 0.014, uTime * 0.009)
  ).xyz * 2.0 - 1.0;
  vec2 uvB = p * 0.047 + vec2(-uTime * 0.008, uTime * 0.011);
  vec2 rotatedB = vec2(
    uvB.x * 0.8 - uvB.y * 0.6,
    uvB.x * 0.6 + uvB.y * 0.8
  );
  vec3 normalB = texture2D(uSurfaceNormal, rotatedB).xyz * 2.0 - 1.0;
  vec3 normalC = texture2D(
    uSurfaceNormal,
    p * 0.23 + vec2(-uTime * 0.021, uTime * 0.013)
  ).xyz * 2.0 - 1.0;

  vec2 micro = vec2(
    dNoise3(vec3(p * 1.35, uTime * 0.22)),
    dNoise3(vec3(p * 1.35 + 17.0, uTime * 0.19))
  ) - 0.5;
  vec2 detailSlope = normalA.xy * 0.34 + normalB.xy * 0.5 + normalC.xy * 0.2 +
    micro * mix(0.06, 0.18, clamp(uNoiseOctaves / 4.0, 0.0, 1.0));
  vec3 normal = normalize(
    vec3(baseNormal.x + detailSlope.x, baseNormal.y, baseNormal.z + detailSlope.y)
  );

  vec3 toSurface = vWorldPosition - uCameraPosition;
  float surfaceDistance = length(toSurface);
  vec3 viewDirection = toSurface / max(surfaceDistance, 0.001);
  float viewAlignment = max(dot(normal, viewDirection), 0.0);
  float snellWindow = smoothstep(0.26, 0.72, viewAlignment);
  float waterFresnel = 0.02 + 0.98 * pow(1.0 - viewAlignment, 5.0);

  // Procedural distortion breaks the baked caustic grid's repeating pattern.
  float distortion = dFbm2(p * 0.09 + vec2(uTime * 0.01, 0.0), max(uNoiseOctaves, 1.0)) - 0.5;
  vec2 causticUv = p + vec2(distortion * 2.4, distortion * 1.8);
  float causticA = sampleCaustics(
    causticUv * 0.062 + vec2(uTime * 0.008, uTime * 0.005)
  );
  float causticB = sampleCaustics(
    causticUv * 0.041 + vec2(0.31 - uTime * 0.006, 0.57 + uTime * 0.004)
  );
  float caustic = causticA * 0.64 + causticB * 0.56;
  if (uCausticSamples > 1.5) {
    caustic += sampleCaustics(
      causticUv * 0.028 - vec2(uTime * 0.004, 0.11 + uTime * 0.003)
    ) * 0.18;
  }
  caustic = clamp(caustic, 0.0, 1.25);
  float causticLift = pow(caustic, 1.25) * (0.45 + 0.55 * uEffectWeights.x);

  // Total internal reflection outside the window carries the deep water colour.
  vec3 reflected = mix(uColorDepth1000, uColorDepth4000, 0.45) *
    (0.5 + 0.6 * causticLift);

  // Refracted sky inside the window: bright aqua broken by caustic veins.
  vec3 skyTone = mix(
    uColorSurface,
    uColorHighlight,
    clamp(causticLift * 0.55, 0.0, 1.0)
  );
  vec3 transmitted = skyTone * (0.34 + causticLift * 1.2) + uColorDepth200 * 0.1;

  // Fresnel balance keeps shallow grazing angles more reflective.
  vec3 color = mix(
    reflected * (0.9 + 0.25 * waterFresnel),
    transmitted * (1.0 - 0.22 * waterFresnel),
    snellWindow
  );

  vec3 sunDirection = normalize(uSunDirection);
  float viewToSun = max(dot(viewDirection, sunDirection), 0.0);
  float sunGlow = pow(viewToSun, 48.0);
  float sunHalo = pow(viewToSun, 9.0);
  vec3 sunColor = mix(uColorSurface, uColorHighlight, 0.78);
  color += sunColor * (sunGlow * 2.4 + sunHalo * 0.1) *
    (0.45 + 0.75 * causticLift) * (0.35 + 0.65 * snellWindow);

  // Grazing-angle glints collapse into single-pixel streaks, so sparkle fades
  // out with distance and near the horizon.
  float sunAlignment = max(dot(normal, sunDirection), 0.0);
  float sparkle = pow(sunAlignment, 90.0) * (0.3 + 1.3 * causticLift) *
    (1.0 - smoothstep(20.0, 48.0, surfaceDistance)) *
    smoothstep(0.06, 0.3, viewAlignment);
  color += uColorHighlight * sparkle * 3.0;

  float haze = texture2D(
    uDetailNoise,
    p * 0.035 + vec2(uTime * 0.002, 0.0)
  ).b;
  color *= 0.88 + 0.22 * haze;

  vec3 clear = exp(-uExtinction * surfaceDistance);
  gl_FragColor = vec4(max(color, vec3(0.0)) * clear, dot(clear, vec3(0.3333)));
}
`

export const MARINE_SNOW_VERTEX_SHADER = `
uniform vec3 uCameraPosition;
uniform vec3 uBoxSize;
uniform vec4 uWakes[4];
uniform float uSnowOpacity;
uniform sampler2D uDetailNoise;
attribute vec3 aOffset;
attribute vec4 aSeed;
varying vec2 vAtlasUv;
varying vec3 vTint;
varying float vAlpha;
${WATER_LIGHT_GLSL}

const float ATLAS_GRID = ${SNOW_ATLAS_GRID.toFixed(1)};
const float TAU = 6.28318530718;

void main() {
  // Big flakes are rare and sink faster than fine dust.
  float heavy = pow(aSeed.z, 4.0);
  float speed = 0.03 + 0.05 * aSeed.w + 0.10 * heavy;
  float swayPhase = aSeed.y * TAU;
  vec3 drift;
  drift.x = sin(uTime * (0.07 + aSeed.x * 0.05) + swayPhase) * 0.38 + uTime * 0.018;
  drift.y = -uTime * speed;
  drift.z = cos(uTime * (0.06 + aSeed.z * 0.05) + swayPhase * 1.37) * 0.3;

  vec3 relative = mod(
    aOffset + drift - uCameraPosition + uBoxSize * 0.5,
    uBoxSize
  ) - uBoxSize * 0.5;
  vec3 worldCenter = uCameraPosition + relative;

  // Anything swimming past stirs the flakes around it.
  for (int index = 0; index < 4; index += 1) {
    vec3 away = worldCenter - uWakes[index].xyz;
    float near = uWakes[index].w * exp(-dot(away, away) * 1.6);
    worldCenter += near * (normalize(away + 0.001) * 0.42 +
      vec3(0.0, 0.25 * sin(uTime * 3.0 + swayPhase), 0.0));
  }

  vec2 noiseUv = vec2(
    worldCenter.x + worldCenter.z * 0.37,
    worldCenter.y * 0.9 + worldCenter.z * 0.53
  ) * 0.055 + vec2(uTime * 0.0025, -uTime * 0.0018);
  float patchDensity = 0.3 + 0.7 * smoothstep(0.35, 0.68, texture2D(uDetailNoise, noiseUv).r);

  vec4 viewPosition = viewMatrix * vec4(worldCenter, 1.0);
  float range = length(viewPosition.xyz);

  // Depth blur: flakes out of focus grow and fade by the same amount.
  float focus = 5.6;
  float blur = clamp(abs(range - focus) / focus - 0.25, 0.0, 1.0);
  float size = mix(0.010, 0.052, heavy);
  float spread = size + blur * (range < focus ? 0.050 : 0.012);
  float angle = aSeed.y * TAU + uTime * (aSeed.x - 0.5) * 0.5;
  viewPosition.xy += mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) *
    position.xy * spread;
  gl_Position = projectionMatrix * viewPosition;

  float frame = mod(floor(aSeed.x * ATLAS_GRID * ATLAS_GRID), ATLAS_GRID * ATLAS_GRID);
  vec2 cell = vec2(mod(frame, ATLAS_GRID), floor(frame / ATLAS_GRID));
  vAtlasUv = (cell + clamp(position.xy + 0.5, 0.02, 0.98)) / ATLAS_GRID;

  vec3 light = uDay * 0.55 + lampLight(worldCenter) * 1.25;
  vTint = light * exp(-uExtinction * range) * mix(0.4, 1.0, aSeed.w) * patchDensity;

  float dim = (size * size) / (spread * spread);
  vAlpha = smoothstep(0.35, 1.1, range) * (1.0 - smoothstep(10.0, 18.0, range)) *
    max(dim, 0.05) * uSnowOpacity;
}
`

export const MARINE_SNOW_FRAGMENT_SHADER = `
uniform sampler2D uSnowAtlas;
varying vec2 vAtlasUv;
varying vec3 vTint;
varying float vAlpha;

void main() {
  vec4 sprite = texture2D(uSnowAtlas, vAtlasUv);
  float alpha = sprite.a * vAlpha;
  if (alpha < 0.002) {
    discard;
  }
  gl_FragColor = vec4(vTint * sprite.r, alpha);
}
`
