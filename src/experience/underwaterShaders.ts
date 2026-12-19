import { SNOW_ATLAS_GRID } from '../config/underwaterOptics'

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

  float edgeAtten = 1.0 - smoothstep(0.62, 0.98, length(unit));
  vec3 swellA = waveComponent(worldXZ, vec2(0.86, 0.50), 0.17, 0.44, 0.34, 0.0, uTime);
  vec3 swellB = waveComponent(worldXZ, vec2(-0.52, 0.85), 0.27, 0.37, 0.22, 1.7, uTime);
  vec3 swellC = waveComponent(worldXZ, vec2(0.35, -0.94), 0.39, 0.53, 0.14, 4.1, uTime);
  vec3 swellD = waveComponent(worldXZ, vec2(-0.91, -0.41), 0.51, 0.62, 0.08, 2.5, uTime);
  vec3 ripple = waveComponent(worldXZ, vec2(0.71, 0.70), 0.78, 0.79, 0.045, 0.6, uTime);

  float height = (swellA.x + swellB.x + swellC.x + swellD.x + ripple.x) * edgeAtten;
  float dhdx = (swellA.y + swellB.y + swellC.y + swellD.y + ripple.y) * edgeAtten;
  float dhdz = (swellA.z + swellB.z + swellC.z + swellD.z + ripple.z) * edgeAtten;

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
uniform vec3 uSunDirection;
uniform vec3 uColorSurface;
uniform vec3 uColorDepth200;
uniform vec3 uColorDepth1000;
uniform vec3 uColorDepth4000;
uniform vec3 uColorHighlight;
uniform sampler2D uSurfaceNormal;
uniform sampler2D uDetailNoise;
varying vec3 vWorldPosition;
varying vec3 vBaseNormal;
${CAUSTICS_GLSL}

void main() {
  vec2 p = vWorldPosition.xz;
  vec3 baseNormal = normalize(vBaseNormal);

  float warp = texture2D(uDetailNoise, p * 0.025 + vec2(uTime * 0.004, 0.0)).r;
  vec2 warpedP = p + (warp - 0.5) * 1.4;

  vec3 normalA = texture2D(
    uSurfaceNormal,
    warpedP * 0.11 + vec2(uTime * 0.014, uTime * 0.009)
  ).xyz * 2.0 - 1.0;
  vec2 uvB = warpedP * 0.049 + vec2(-uTime * 0.008, uTime * 0.011);
  vec2 rotatedB = vec2(
    uvB.x * 0.8 - uvB.y * 0.6,
    uvB.x * 0.6 + uvB.y * 0.8
  );
  vec3 normalB = texture2D(uSurfaceNormal, rotatedB).xyz * 2.0 - 1.0;
  vec3 normalC = texture2D(
    uSurfaceNormal,
    p * 0.27 + vec2(-uTime * 0.022, uTime * 0.014)
  ).xyz * 2.0 - 1.0;

  vec2 detailSlope = normalA.xy * 0.36 + normalB.xy * 0.52 + normalC.xy * 0.22;
  vec3 normal = normalize(
    vec3(baseNormal.x + detailSlope.x, baseNormal.y, baseNormal.z + detailSlope.y)
  );

  vec3 toSurface = vWorldPosition - uCameraPosition;
  float surfaceDistance = length(toSurface);
  vec3 viewDirection = toSurface / max(surfaceDistance, 0.001);
  float viewAlignment = max(dot(normal, viewDirection), 0.0);
  float snellWindow = smoothstep(0.24, 0.68, viewAlignment);

  float causticA = sampleCaustics(
    warpedP * 0.068 + vec2(uTime * 0.0085, uTime * 0.005)
  );
  float causticB = sampleCaustics(
    warpedP * 0.043 + vec2(0.31 - uTime * 0.006, 0.57 + uTime * 0.0045)
  );
  float caustic = clamp(causticA * 0.64 + causticB * 0.58, 0.0, 1.3);
  float causticLift = pow(caustic, 1.3);

  // Outside the Snell cone, total internal reflection mirrors deeper water tones.
  vec3 reflected = mix(uColorDepth1000, uColorDepth4000, 0.55) *
    (0.45 + 0.55 * causticLift) + uColorDepth200 * 0.05 * (1.0 - viewAlignment);

  // Inside the Snell window, refracted surface radiance carries bright caustic veins.
  vec3 skyTone = mix(
    uColorSurface,
    uColorHighlight,
    clamp(causticLift * 0.52, 0.0, 1.0)
  );
  vec3 transmitted = skyTone * (0.36 + causticLift * 1.15) + uColorDepth200 * 0.14;

  vec3 color = mix(reflected, transmitted, snellWindow);

  vec3 sunDirection = normalize(uSunDirection);
  float viewToSun = max(dot(viewDirection, sunDirection), 0.0);
  float sunGlow = pow(viewToSun, 36.0);
  float sunHalo = pow(viewToSun, 7.0);
  vec3 sunColor = mix(uColorSurface, uColorHighlight, 0.8);
  color += sunColor * (sunGlow * 1.9 + sunHalo * 0.16) *
    (0.45 + 0.75 * causticLift) * (0.32 + 0.68 * snellWindow);

  // Restrained specular glints fade smoothly with distance to avoid pixel aliasing.
  float sunAlignment = max(dot(normal, sunDirection), 0.0);
  float sparkle = min(pow(sunAlignment, 96.0), 1.0) * (0.28 + 1.1 * causticLift) *
    (1.0 - smoothstep(18.0, 44.0, surfaceDistance)) *
    smoothstep(0.08, 0.32, viewAlignment);
  color += uColorHighlight * sparkle * 1.8;

  float haze = texture2D(
    uDetailNoise,
    p * 0.032 + vec2(uTime * 0.0022, -uTime * 0.0014)
  ).b;
  color *= 0.86 + 0.24 * haze;

  gl_FragColor = vec4(max(color, vec3(0.0)), 1.0);
}
`

export const MARINE_SNOW_VERTEX_SHADER = `
uniform float uTime;
uniform vec3 uCameraPosition;
uniform vec3 uBoxSize;
uniform vec3 uExtinction;
uniform vec3 uLightColor;
uniform vec3 uDeepSnowColor;
uniform float uSurfaceHeight;
uniform float uSnowOpacity;
uniform float uSunStrength;
uniform float uSnowAmbientFloor;
uniform sampler2D uDetailNoise;
attribute vec3 aOffset;
attribute vec4 aSeed;
varying vec2 vAtlasUv;
varying vec3 vTint;
varying float vAlpha;

const float ATLAS_GRID = ${SNOW_ATLAS_GRID.toFixed(1)};
const float TAU = 6.28318530718;

void main() {
  float speed = 0.032 + aSeed.w * 0.068;
  float swayPhase = aSeed.y * TAU + aOffset.y * 0.35;
  vec3 drift;
  drift.x =
    sin(uTime * (0.065 + aSeed.x * 0.045) + swayPhase) * 0.48 +
    cos(uTime * 0.025 + aOffset.z * 0.28) * 0.22;
  drift.y = -uTime * speed + sin(uTime * 0.04 + swayPhase) * 0.08;
  drift.z =
    cos(uTime * (0.055 + aSeed.z * 0.045) + swayPhase * 1.37) * 0.38 +
    sin(uTime * 0.028 + aOffset.x * 0.24) * 0.2;

  vec3 relative = mod(
    aOffset + drift - uCameraPosition + uBoxSize * 0.5,
    uBoxSize
  ) - uBoxSize * 0.5;
  vec3 worldCenter = uCameraPosition + relative;

  vec2 noiseUv = vec2(
    worldCenter.x + worldCenter.z * 0.37,
    worldCenter.y * 0.9 + worldCenter.z * 0.53
  ) * 0.052 + vec2(uTime * 0.0025, -uTime * 0.0018);
  float patchNoise = texture2D(uDetailNoise, noiseUv).r;
  float patchDensity = 0.38 + 0.62 * smoothstep(0.30, 0.72, patchNoise);

  // Three organic size regimes: fine grain, medium flocs, and sparse foreground flakes.
  float size = mix(0.014, 0.082, pow(aSeed.z, 3.1));
  float spin = (aSeed.x - 0.5) * 0.42;
  float angle = aSeed.y * TAU + uTime * spin;
  vec2 rotated = vec2(
    position.x * cos(angle) - position.y * sin(angle),
    position.x * sin(angle) + position.y * cos(angle)
  );

  vec4 viewPosition = viewMatrix * vec4(worldCenter, 1.0);
  viewPosition.xy += rotated * size;
  gl_Position = projectionMatrix * viewPosition;

  float frame = mod(floor(aSeed.x * ATLAS_GRID * ATLAS_GRID), ATLAS_GRID * ATLAS_GRID);
  vec2 cell = vec2(mod(frame, ATLAS_GRID), floor(frame / ATLAS_GRID));
  vec2 localUv = clamp(position.xy + 0.5, 0.02, 0.98);
  vAtlasUv = (cell + localUv) / ATLAS_GRID;

  float distanceToCamera = length(viewPosition.xyz);
  float belowSurface = max(uSurfaceHeight - worldCenter.y, 0.0);
  float surfaceSun = exp(-belowSurface * 0.042) * uSunStrength;
  float lightFalloff = max(surfaceSun, uSnowAmbientFloor);
  vec3 snowColor = mix(uDeepSnowColor, uLightColor, surfaceSun);
  vec3 transmittance = exp(-uExtinction * distanceToCamera);
  float brightness = mix(0.45, 1.05, aSeed.w);
  vTint = snowColor * brightness * lightFalloff * transmittance * patchDensity;

  // Larger foreground flakes fade slightly earlier so they stay soft and never bloat.
  float largeBias = smoothstep(0.7, 1.0, aSeed.z) * 0.7;
  float nearFade = smoothstep(1.0 + largeBias, 2.5 + largeBias, distanceToCamera);
  float farFade = 1.0 - smoothstep(14.0, 23.0, distanceToCamera);
  vAlpha = nearFade * farFade * uSnowOpacity;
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
  if (alpha < 0.006) {
    discard;
  }
  gl_FragColor = vec4(vTint * sprite.r, alpha);
}
`
