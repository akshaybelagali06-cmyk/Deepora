import { REFRACTION_DEPTH_RANGE } from '../config/underwaterOptics'
import { PROCEDURAL_NOISE_GLSL } from './proceduralNoise'
import { COMMON_GLSL } from './underwaterShaders'

const MAX_VOLUMETRIC_STEPS = 24

export const VOLUMETRIC_FRAGMENT_SHADER = `
uniform sampler2D uSceneDepth;
uniform sampler2D uDetailNoise;
uniform mat4 uCameraWorld;
uniform vec3 uCameraPosition;
uniform vec3 uSunDirection;
uniform vec3 uExtinction;
uniform vec3 uColorSurface;
uniform vec3 uColorDepth200;
uniform float uNear;
uniform float uFar;
uniform float uTanHalfFov;
uniform float uAspect;
uniform float uTime;
uniform float uSurfaceHeight;
uniform float uMaxDistance;
uniform float uStepCount;
uniform float uIntensity;
uniform float uShafts;
uniform float uNoiseOctaves;
varying vec2 vUv;
${COMMON_GLSL}
${PROCEDURAL_NOISE_GLSL}

void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 viewRay = vec3(
    ndc.x * uAspect * uTanHalfFov,
    ndc.y * uTanHalfFov,
    -1.0
  );
  vec3 rayDirection = normalize(mat3(uCameraWorld) * viewRay);
  float rayScale = length(viewRay);

  float depth = texture2D(uSceneDepth, vUv).x;
  float linearDepth = linearizeDepth(depth, uNear, uFar);
  float maxDistance = depth >= 0.99999
    ? uMaxDistance
    : min(linearDepth * rayScale, uMaxDistance);

  float start = 0.6;
  if (maxDistance <= start) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  float steps = max(uStepCount, 1.0);
  float stepSize = (maxDistance - start) / steps;
  float dither = hash12(gl_FragCoord.xy + vec2(17.0, 31.0));
  vec3 sunDirection = normalize(uSunDirection);
  float cosTheta = max(dot(rayDirection, sunDirection), 0.0);
  float phase = 0.42 + 0.48 * pow(cosTheta, 2.0) + 0.45 * pow(cosTheta, 10.0);
  vec3 scatterColor = mix(uColorDepth200, uColorSurface, 0.45);

  vec3 accumulated = vec3(0.0);

  for (int index = 0; index < ${MAX_VOLUMETRIC_STEPS}; index += 1) {
    if (float(index) >= steps) {
      break;
    }

    float distanceAlongRay = start + (float(index) + dither) * stepSize;
    vec3 point = uCameraPosition + rayDirection * distanceAlongRay;
    float belowSurface = max(uSurfaceHeight - point.y, 0.0);

    // Project the sample back up the sun direction onto the surface plane.
    // Soft patches on that plane become shafts of light along the sun direction.
    float toSurface = belowSurface / max(sunDirection.y, 0.1);
    vec2 surfacePoint = point.xz + sunDirection.xz * toSurface;

    vec2 shaftUvA = surfacePoint * vec2(0.085, 0.07) +
      vec2(uTime * 0.006, uTime * 0.003);
    vec2 shaftUvB = surfacePoint * vec2(0.052, 0.041) +
      vec2(0.37 - uTime * 0.0045, 0.61 + uTime * 0.002);
    float fieldA = texture2D(uDetailNoise, shaftUvA).r;
    float fieldB = texture2D(uDetailNoise, shaftUvB).g;
    float shafts = smoothstep(0.69, 0.81, fieldA * 0.62 + fieldB * 0.55);

    float breakup = texture2D(
      uDetailNoise,
      surfacePoint * 0.14 + vec2(uTime * 0.009, -uTime * 0.007)
    ).b;
    shafts *= 0.62 + 0.5 * breakup;
    float organic = dNoise3(vec3(surfacePoint * 0.09, uTime * 0.07));
    shafts *= 0.72 + 0.56 * organic;

    float vertical = uShafts * exp(-min(belowSurface, 9.0) * 0.12) *
      smoothstep(0.0, 1.2, belowSurface + 0.25);
    vec3 depthTint = exp(-uExtinction * min(belowSurface, 12.0) * 0.35);
    float nearFade = smoothstep(0.6, 2.2, distanceAlongRay);

    accumulated += scatterColor * depthTint *
      (shafts * vertical * nearFade) * stepSize;
  }

  accumulated *= phase * uIntensity;
  gl_FragColor = vec4(max(accumulated, vec3(0.0)), 1.0);
}
`

/** Copies the scene for screen-space refraction, packing linear depth in alpha. */
export const REFRACTION_COPY_FRAGMENT_SHADER = `
uniform sampler2D uSceneColor;
uniform sampler2D uSceneDepth;
uniform float uNear;
uniform float uFar;
varying vec2 vUv;
${COMMON_GLSL}

void main() {
  vec4 scene = texture2D(uSceneColor, vUv);
  float depth = texture2D(uSceneDepth, vUv).x;
  float linear = linearizeDepth(depth, uNear, uFar);
  gl_FragColor = vec4(
    scene.rgb,
    clamp(linear / ${REFRACTION_DEPTH_RANGE}.0, 0.0, 1.0)
  );
}
`

/** Keeps only light brighter than its surroundings, then blurs it one way at a time. */
export const BLOOM_FRAGMENT_SHADER = `
uniform sampler2D uSource;
uniform vec2 uStep;
uniform float uThreshold;
varying vec2 vUv;

vec3 take(vec2 offset) {
  vec3 color = min(texture2D(uSource, vUv + uStep * offset).rgb, vec3(6.0));
  return max(color - uThreshold, vec3(0.0));
}

void main() {
  vec3 sum = take(vec2(0.0)) * 0.2270;
  sum += (take(vec2(1.3846)) + take(vec2(-1.3846))) * 0.3162;
  sum += (take(vec2(3.2308)) + take(vec2(-3.2308))) * 0.0703;
  gl_FragColor = vec4(sum, 1.0);
}
`

export const COMPOSITE_FRAGMENT_SHADER = `
uniform sampler2D uSceneColor;
uniform sampler2D uVolumetric;
uniform sampler2D uBloom;
uniform mat4 uCameraWorld;
uniform vec3 uCameraPosition;
uniform vec3 uSunDirection;
uniform vec3 uColorSurface;
uniform vec3 uColorDepth200;
uniform vec3 uColorDepth1000;
uniform vec3 uColorDepth4000;
uniform vec3 uColorDepth6000;
uniform vec3 uColorInk;
uniform vec3 uWaterTint;
uniform vec3 uLampDirection;
uniform float uLampPower;
uniform float uShafts;
uniform float uTanHalfFov;
uniform float uAspect;
uniform float uExposure;
uniform float uBloomStrength;
uniform float uTime;
uniform vec2 uVolumetricTexel;
varying vec2 vUv;
${COMMON_GLSL}

vec3 sampleVolumetric(vec2 uv) {
  vec2 stepSize = uVolumetricTexel;
  // Tent filter hides the low-resolution ray-march dither when upscaled.
  vec3 sum = texture2D(uVolumetric, uv).rgb * 0.4;
  sum += texture2D(uVolumetric, uv + vec2(stepSize.x, stepSize.y)).rgb * 0.15;
  sum += texture2D(uVolumetric, uv + vec2(-stepSize.x, stepSize.y)).rgb * 0.15;
  sum += texture2D(uVolumetric, uv + vec2(stepSize.x, -stepSize.y)).rgb * 0.15;
  sum += texture2D(uVolumetric, uv + vec2(-stepSize.x, -stepSize.y)).rgb * 0.15;
  return sum;
}

vec3 waterBackground(vec3 direction) {
  float y = direction.y;
  vec3 sunDirection = normalize(uSunDirection);
  float sunAmount = max(dot(direction, sunDirection), 0.0);

  // Continuous token-driven water column: luminous teal at the horizon,
  // falling through deep blue-teal into near-ink toward the depths.
  vec3 horizonTone = mix(uColorDepth1000, uColorDepth200, 0.34);
  vec3 deepTone = mix(uColorDepth4000, uColorDepth1000, 0.28);
  vec3 abyssTone = mix(uColorDepth6000, uColorInk, 0.42);
  vec3 aboveTone = mix(uColorDepth200, uColorSurface, 0.35);

  vec3 color = mix(horizonTone, deepTone, 1.0 - smoothstep(-0.30, 0.03, y));
  color = mix(color, abyssTone, 1.0 - smoothstep(-0.46, -0.08, y));
  // Light still comes from above long after the surface is out of sight.
  color = mix(color, aboveTone, smoothstep(0.02, 0.62, y) * 0.8);

  vec3 scatterTint = mix(uColorDepth1000, uColorSurface, 0.4);
  float horizonBand = exp(-abs(y) * 9.0);
  vec2 flatDirection = normalize(vec2(direction.x, direction.z) + vec2(0.0001));
  vec2 flatSun = normalize(vec2(sunDirection.x, sunDirection.z) + vec2(0.0001));
  float azimuth = max(dot(flatDirection, flatSun), 0.0);
  float sunHalo = (pow(sunAmount, 6.0) * 0.25 + pow(sunAmount, 24.0) * 0.2) * uShafts;
  color += scatterTint * (horizonBand * (0.1 + 0.16 * azimuth) * uShafts + sunHalo * 0.3);

  float sideVariation =
    0.95 + 0.1 * smoothstep(-0.6, 0.6, direction.x * 0.7 + direction.z * 0.4);
  return max(color * sideVariation, vec3(0.0)) * uWaterTint;
}

void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 viewRay = vec3(
    ndc.x * uAspect * uTanHalfFov,
    ndc.y * uTanHalfFov,
    -1.0
  );
  vec3 rayDirection = normalize(mat3(uCameraWorld) * viewRay);

  // Alpha tells how much of the open water is hidden: solid things far away let the
  // colour of the water through.
  vec4 scene = texture2D(uSceneColor, vUv);
  vec3 color = scene.rgb + waterBackground(rayDirection) * (1.0 - clamp(scene.a, 0.0, 1.0));

  // The beam lights the fine dust that is too small to draw.
  float aim = max(dot(rayDirection, uLampDirection), 0.0);
  color += vec3(0.30, 0.52, 0.60) * min(uLampPower, 1.1) *
    (0.012 * pow(aim, 10.0) + 0.020 * pow(aim, 70.0));

  color += sampleVolumetric(vUv);
  color += texture2D(uBloom, vUv).rgb * uBloomStrength;
  color *= uExposure;
  color = acesToneMap(color);
  color = linearToSrgb(color);

  float corner = dot(ndc * vec2(0.62, 0.72), ndc * vec2(0.62, 0.72));
  color *= 1.0 - 0.30 * smoothstep(0.25, 1.1, corner);

  float noise = hash12(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5;
  // Fine sensor grain, and enough dither to keep dark gradients smooth.
  color += noise * (1.3 / 255.0 + 0.010 * (1.0 - smoothstep(0.0, 0.5, color.g)));
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`
