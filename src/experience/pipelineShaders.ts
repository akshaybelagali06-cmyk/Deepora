import { COMMON_GLSL } from './underwaterShaders'

const MAX_VOLUMETRIC_STEPS = 24

export const VOLUMETRIC_FRAGMENT_SHADER = `
uniform sampler2D uSceneDepth;
uniform sampler2D uDetailNoise;
uniform sampler2D uCausticsTile;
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
uniform float uShaftStrength;
varying vec2 vUv;
${COMMON_GLSL}

void main() {
  if (uShaftStrength <= 0.001) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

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

  float start = 0.8;
  if (maxDistance <= start) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  float steps = max(uStepCount, 1.0);
  float stepSize = (maxDistance - start) / steps;
  float dither = hash12(gl_FragCoord.xy + vec2(17.0, 31.0));
  vec3 sunDirection = normalize(uSunDirection);
  float cosTheta = max(dot(rayDirection, sunDirection), 0.0);
  float phase = 0.35 + 0.52 * pow(cosTheta, 2.0) + 0.65 * pow(cosTheta, 8.0);
  vec3 scatterColor = mix(uColorDepth200, uColorSurface, 0.52);

  vec3 accumulated = vec3(0.0);

  for (int index = 0; index < ${MAX_VOLUMETRIC_STEPS}; index += 1) {
    if (float(index) >= steps) {
      break;
    }

    float distanceAlongRay = start + (float(index) + dither) * stepSize;
    vec3 point = uCameraPosition + rayDirection * distanceAlongRay;
    float belowSurface = max(uSurfaceHeight - point.y, 0.0);

    // Project sample back along sun direction onto the surface plane so light
    // rays align naturally with the overhead caustic filaments.
    float toSurface = belowSurface / max(sunDirection.y, 0.14);
    vec2 surfacePoint = point.xz + sunDirection.xz * toSurface;

    vec2 shaftUvA = surfacePoint * vec2(0.068, 0.058) +
      vec2(uTime * 0.006, uTime * 0.003);
    vec2 shaftUvB = surfacePoint * vec2(0.042, 0.036) +
      vec2(0.37 - uTime * 0.0045, 0.61 + uTime * 0.002);
    float fieldA = texture2D(uDetailNoise, shaftUvA).r;
    float fieldB = texture2D(uDetailNoise, shaftUvB).g;
    float shafts = smoothstep(0.42, 0.78, fieldA * 0.56 + fieldB * 0.52);

    float causticRay = texture2D(
      uCausticsTile,
      surfacePoint * 0.055 + vec2(uTime * 0.007, uTime * 0.0045)
    ).r;
    shafts *= 0.55 + 0.85 * causticRay;

    float breakup = texture2D(
      uDetailNoise,
      surfacePoint * 0.13 + vec2(uTime * 0.008, -uTime * 0.006)
    ).b;
    shafts *= 0.68 + 0.45 * breakup;

    float vertical = exp(-belowSurface * 0.085) *
      smoothstep(0.0, 1.4, belowSurface + 0.25);
    vec3 depthTint = exp(-uExtinction * belowSurface * 0.32);
    float nearFade = smoothstep(0.8, 3.0, distanceAlongRay);
    float farFade = 1.0 - smoothstep(uMaxDistance * 0.55, uMaxDistance, distanceAlongRay);

    accumulated += scatterColor * depthTint *
      (shafts * vertical * nearFade * farFade) * stepSize;
  }

  accumulated *= phase * uIntensity * uShaftStrength;
  gl_FragColor = vec4(max(accumulated, vec3(0.0)), 1.0);
}
`

export const COMPOSITE_FRAGMENT_SHADER = `
uniform sampler2D uSceneColor;
uniform sampler2D uSceneDepth;
uniform sampler2D uVolumetric;
uniform sampler2D uDetailNoise;
uniform mat4 uCameraWorld;
uniform vec3 uSunDirection;
uniform vec3 uExtinction;
uniform vec3 uColorSurface;
uniform vec3 uColorDepth1000;
uniform vec3 uWaterTopColor;
uniform vec3 uWaterHorizonColor;
uniform vec3 uWaterDeepColor;
uniform float uNear;
uniform float uFar;
uniform float uTanHalfFov;
uniform float uAspect;
uniform float uExposure;
uniform float uBackgroundIntensity;
uniform float uSunStrength;
uniform float uShaftStrength;
uniform float uExtinctionScale;
uniform float uTurbidityStrength;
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

float sampleTurbidityLayer(vec3 direction, float scale, vec2 drift, int channel) {
  // 1 / TAU = 0.15915494309 keeps azimuthal wrapping seamless across integer scales.
  vec2 proj = vec2(
    (atan(direction.x, -direction.z) * 0.15915494309 + 0.5) * scale,
    direction.y * 0.45 * scale
  ) + drift;
  vec4 n = texture2D(uDetailNoise, proj);
  return channel == 0 ? n.r : (channel == 1 ? n.g : n.b);
}

vec3 waterBackground(vec3 direction) {
  float y = direction.y;
  vec3 sunDirection = normalize(uSunDirection);
  float sunAmount = max(dot(direction, sunDirection), 0.0);

  // Depth-parameterized water column gradient driven by design tokens.
  float downward = 1.0 - smoothstep(-0.28, 0.08, y);
  float deepest = 1.0 - smoothstep(-0.42, -0.06, y);
  vec3 color = mix(uWaterTopColor, uWaterHorizonColor, downward);
  color = mix(color, uWaterDeepColor, deepest);

  // Directional in-scattering cone around the refracted sun vector.
  vec3 scatterTint = mix(uColorDepth1000, uColorSurface, 0.46);
  float horizonBand = exp(-abs(y + 0.02) * 7.5);
  vec2 flatDirection = normalize(vec2(direction.x, direction.z) + vec2(0.0001));
  vec2 flatSun = normalize(vec2(sunDirection.x, sunDirection.z) + vec2(0.0001));
  float azimuth = max(dot(flatDirection, flatSun), 0.0);
  float sunCone = pow(sunAmount, 3.5) * 0.22 + pow(sunAmount, 14.0) * 0.26;
  color += scatterTint * uSunStrength *
    (horizonBand * (0.12 + 0.18 * azimuth) + sunCone * 0.48);

  // Multi-layer parallax turbidity wisps prevent flat screen-space gradients.
  float turbNear = sampleTurbidityLayer(
    direction,
    2.0,
    vec2(uTime * 0.0024, -uTime * 0.0012),
    0
  );
  float turbMid = sampleTurbidityLayer(
    direction,
    4.0,
    vec2(-uTime * 0.0016, uTime * 0.0018),
    1
  );
  float turbFar = sampleTurbidityLayer(
    direction,
    7.0,
    vec2(uTime * 0.0011, uTime * 0.0009),
    2
  );
  float turbidity = (turbNear * 0.48 + turbMid * 0.34 + turbFar * 0.18) - 0.5;
  float wispWeight = (0.16 + 0.14 * sunAmount) * uTurbidityStrength;
  color *= 1.0 + turbidity * wispWeight;

  float sideVariation =
    0.94 + 0.09 * smoothstep(-0.6, 0.6, direction.x * 0.7 + direction.z * 0.4);
  color *= uBackgroundIntensity * sideVariation;

  return max(color, vec3(0.0));
}

void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 viewRay = vec3(
    ndc.x * uAspect * uTanHalfFov,
    ndc.y * uTanHalfFov,
    -1.0
  );
  vec3 rayDirection = normalize(mat3(uCameraWorld) * viewRay);
  float rayScale = length(viewRay);

  vec3 sceneColor = texture2D(uSceneColor, vUv).rgb;
  float depth = texture2D(uSceneDepth, vUv).x;
  vec3 background = waterBackground(rayDirection);

  vec3 color;
  if (depth >= 0.99999) {
    // Scene target clears to transparent black, so open-water pixels add snow cleanly.
    color = background + sceneColor;
  } else {
    float linearDepth = linearizeDepth(depth, uNear, uFar);
    float distanceToSurface = linearDepth * rayScale;
    vec3 transmittance = exp(-uExtinction * uExtinctionScale * distanceToSurface);
    color = sceneColor * transmittance + background * (1.0 - transmittance);
  }

  if (uShaftStrength > 0.001) {
    color += sampleVolumetric(vUv);
  }

  color *= uExposure;
  color = acesToneMap(color);
  color = linearToSrgb(color);

  float dither = (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(color + dither, 0.0, 1.0), 1.0);
}
`
