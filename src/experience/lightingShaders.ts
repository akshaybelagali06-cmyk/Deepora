import {
  MAX_LOCAL_LIGHTS,
  MAX_SHADOW_TAPS,
  REFRACTION_DEPTH_RANGE,
} from '../config/underwaterOptics'
import { PROCEDURAL_NOISE_GLSL } from './proceduralNoise'

function vogelDisk(count: number): string {
  const goldenAngle = 2.399963229728653
  const points: string[] = []
  for (let i = 0; i < count; i += 1) {
    const radius = Math.sqrt((i + 0.5) / count)
    const angle = i * goldenAngle
    points.push(
      `vec2(${(Math.cos(angle) * radius).toFixed(5)}, ${(Math.sin(angle) * radius).toFixed(5)})`,
    )
  }
  return points.join(', ')
}

/** Light shared by animals, rock, mud, plumes and particles. */
export const WATER_LIGHT_GLSL = `
uniform float uTime;
uniform vec3 uDay;
uniform float uCaustics;
uniform vec3 uLampPosition;
uniform vec3 uLampDirection;
uniform float uLampPower;
uniform vec3 uExtinction;
uniform vec3 uWaterUp;
uniform vec3 uWaterSide;
uniform vec3 uWaterDown;
uniform sampler2D uCausticsTile;
uniform vec4 uEffectWeights;
uniform vec3 uSunDirection;
uniform float uSurfaceHeight;
uniform float uNoiseOctaves;
uniform float uCausticSamples;
uniform float uReflectionSamples;
uniform float uLocalLightCount;
uniform vec4 uLocalLightPos[${MAX_LOCAL_LIGHTS}];
uniform vec4 uLocalLightColor[${MAX_LOCAL_LIGHTS}];
uniform sampler2D uShadowMap;
uniform mat4 uShadowMatrix;
uniform vec2 uShadowTexel;
uniform float uShadowStrength;
uniform float uShadowTaps;
uniform float uShadowEnabled;
uniform sampler2D uRefractionMap;
uniform float uRefractionStrength;
uniform vec2 uResolution;
uniform vec3 uCameraRight;
uniform vec3 uCameraUp;

const vec3 LAMP_TINT = vec3(1.0, 0.95, 0.86);
const float SHADOW_TAPS = ${MAX_SHADOW_TAPS}.0;
${PROCEDURAL_NOISE_GLSL}

float lampCone(vec3 point) {
  vec3 ray = point - uLampPosition;
  float range = length(ray);
  float aim = dot(ray / max(range, 0.001), uLampDirection);
  // A bright centre, a soft edge, and the faint spill every real lamp has.
  float cone = smoothstep(0.90, 0.992, aim) + 0.16 * smoothstep(0.55, 0.95, aim);
  return cone * uLampPower * 34.0 / (6.0 + range * range);
}

vec3 lampLight(vec3 point) {
  // Large animals are met from far away, so the lamp is treated as sent ahead to them.
  return LAMP_TINT * lampCone(point) *
    exp(-uExtinction * min(distance(point, uLampPosition), 6.0));
}

float fresnelSchlick(float cosTheta, float f0) {
  return f0 + (1.0 - f0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
}

float fresnelRoughness(float cosTheta, float f0, float roughness) {
  float grazing = pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
  return f0 + (max(1.0 - roughness, f0) - f0) * grazing;
}

float ggxDistribution(float nh, float roughness) {
  float a = roughness * roughness;
  float a2 = a * a;
  float d = nh * nh * (a2 - 1.0) + 1.0;
  return a2 / (3.14159 * d * d);
}

float ggxVisibility(float nl, float nv, float roughness) {
  float a = roughness * roughness;
  float a2 = a * a;
  float gv = nl * sqrt(nv * nv * (1.0 - a2) + a2);
  float gl = nv * sqrt(nl * nl * (1.0 - a2) + a2);
  return 0.5 / max(gv + gl, 0.0001);
}

// Cook-Torrance specular lobe with height-correlated Smith visibility.
float ggx(vec3 n, vec3 v, vec3 l, float roughness, float f0) {
  vec3 h = normalize(v + l);
  float nh = max(dot(n, h), 0.0);
  float nl = max(dot(n, l), 0.0);
  float nv = max(dot(n, v), 0.001);
  float d = ggxDistribution(nh, max(roughness, 0.04));
  float vis = ggxVisibility(nl, nv, max(roughness, 0.04));
  float f = fresnelSchlick(max(dot(v, h), 0.0), f0);
  return min(d * vis * f * nl, 24.0);
}

// Water seen in a direction: the environment map for wet reflections.
vec3 waterAround(vec3 direction) {
  vec3 sides = mix(uWaterDown, uWaterSide, smoothstep(-0.7, 0.05, direction.y));
  return mix(sides, uWaterUp, smoothstep(0.1, 0.95, direction.y));
}

vec3 waterReflection(vec3 direction, float roughness) {
  vec3 sharp = waterAround(normalize(direction));
  vec3 blurred = waterAround(vec3(0.0, 0.35, -1.0)) * 0.5 +
    waterAround(vec3(0.0, 0.9, 0.0)) * 0.3 +
    waterAround(vec3(0.0, -0.6, 0.0)) * 0.2;
  vec3 env = mix(sharp, blurred, clamp(roughness, 0.0, 1.0));
  if (uReflectionSamples > 1.5) {
    vec3 alt = waterAround(normalize(mix(direction, vec3(0.0, 1.0, 0.0), 0.22 * roughness)));
    env = mix(env, alt, 0.45 * roughness);
  }
  return env;
}

// Grazing-angle light scattered at the silhouette, kept separate from mirror reflection.
vec3 rimScatter(vec3 n, vec3 v, vec3 albedo, float roughness, float strength) {
  float grazing = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  vec3 ambient = uWaterSide * 0.45 + uWaterUp * 0.55;
  return (ambient + uDay * 0.35) * albedo *
    grazing * strength * (0.35 + 0.65 * (1.0 - roughness));
}

float causticSample(vec2 uv) {
  float a = texture2D(uCausticsTile, uv + vec2(uTime * 0.021, uTime * 0.013)).r;
  float b = texture2D(uCausticsTile, uv * 0.77 - vec2(uTime * 0.017, uTime * 0.019)).r;
  return min(a, b);
}

// Projects a point along the sunlight back to the surface, so the caustic tile
// correlates with wave shadows higher in the column. Depth dims and softens it.
vec3 causticPattern(vec3 point) {
  float below = max(uSurfaceHeight - point.y, 0.0);
  vec3 sunDirection = normalize(uSunDirection);
  vec2 projected = point.xz + sunDirection.xz * (below / max(sunDirection.y, 0.08));
  float diffusion = 1.0 - exp(-below * 0.015);
  vec2 warp = vec2(
    dNoise3(vec3(projected * 0.55, uTime * 0.06)),
    dNoise3(vec3(projected * 0.55 + 23.0, uTime * 0.05))
  ) - 0.5;
  vec2 q = projected * 0.15 + warp * 0.075 * diffusion;
  float base = causticSample(q);
  vec3 color = vec3(base);
  if (uCausticSamples > 1.5) {
    vec2 dispersion = normalize(sunDirection.xz + vec2(0.0001)) *
      0.012 * (0.4 + 0.6 * diffusion);
    color = vec3(
      causticSample(q + dispersion),
      base,
      causticSample(q - dispersion)
    );
  }
  if (uCausticSamples > 2.5) {
    float layer = causticSample(q * 1.41 + vec2(0.31, 0.57));
    color *= 0.72 + 0.55 * layer;
  }
  float localFade = exp(-below * 0.0045) * exp(-min(below, 80.0) * 0.002);
  return color * 2.6 * localFade * mix(1.0, 0.65, diffusion);
}

float causticAt(vec3 point) {
  return dot(causticPattern(point), vec3(1.0)) * 0.3333;
}

// Sun-only soft shadow map lookup. Off by default until the shadow pass runs.
float shadowPCF(vec2 uv, float compare, float radius) {
  vec2 offsets[${MAX_SHADOW_TAPS}] = vec2[${MAX_SHADOW_TAPS}](${vogelDisk(MAX_SHADOW_TAPS)});
  float sum = 0.0;
  float taps = clamp(uShadowTaps, 1.0, SHADOW_TAPS);
  for (int i = 0; i < ${MAX_SHADOW_TAPS}; i += 1) {
    if (float(i) >= taps) break;
    vec2 offset = offsets[i] * radius * uShadowTexel;
    float stored = texture2D(uShadowMap, uv + offset).r;
    sum += step(compare, stored);
  }
  return sum / taps;
}

float shadowVisibility(vec3 point) {
  float amount = clamp(uShadowStrength * uEffectWeights.y, 0.0, 1.0);
  if (amount <= 0.001 || uShadowEnabled < 0.5) return 1.0;
  vec4 clip = uShadowMatrix * vec4(point, 1.0);
  vec3 coord = clip.xyz / max(clip.w, 0.0001);
  if (
    coord.x <= 0.0 || coord.x >= 1.0 ||
    coord.y <= 0.0 || coord.y >= 1.0 ||
    coord.z <= 0.0 || coord.z >= 1.0
  ) {
    return 1.0;
  }
  float compare = coord.z - 0.0025;
  // Short blocker search widens the filter in penumbra, then PCF softens the edge.
  float blockerSum = 0.0;
  float blockerCount = 0.0;
  vec2 offsets[4] = vec2[4](
    vec2(0.35, 0.10), vec2(-0.32, 0.28), vec2(0.12, -0.4), vec2(-0.24, -0.24)
  );
  for (int i = 0; i < 4; i += 1) {
    float stored = texture2D(uShadowMap, coord.xy + offsets[i] * 2.2 * uShadowTexel).r;
    if (stored < compare) {
      blockerSum += stored;
      blockerCount += 1.0;
    }
  }
  float radius = 1.35;
  if (blockerCount > 0.5) {
    float blockerDepth = blockerSum / blockerCount;
    radius = clamp((compare - blockerDepth) * 190.0, 1.2, 7.5);
  }
  float visibility = shadowPCF(coord.xy, compare, radius);
  return mix(1.0, visibility, amount);
}

vec3 localLighting(
  vec3 point,
  vec3 n,
  vec3 v,
  vec3 albedo,
  float roughness,
  float f0
) {
  if (uEffectWeights.z <= 0.001 || uLocalLightCount < 0.5) return vec3(0.0);
  vec3 sum = vec3(0.0);
  int count = int(uLocalLightCount + 0.5);
  for (int i = 0; i < ${MAX_LOCAL_LIGHTS}; i += 1) {
    if (i >= count) break;
    vec4 sphere = uLocalLightPos[i];
    vec3 offset = sphere.xyz - point;
    float distanceToLight = length(offset);
    float radius = max(sphere.w, 0.001);
    if (distanceToLight >= radius) continue;
    vec3 l = offset / max(distanceToLight, 0.001);
    float reach = 1.0 - smoothstep(0.0, radius, distanceToLight);
    float falloff = reach * reach / (1.0 + distanceToLight * distanceToLight * 0.7);
    vec3 radiance = uLocalLightColor[i].rgb * falloff;
    float wrapped = max((dot(n, l) + 0.35) / 1.35, 0.0);
    vec3 diffuse = albedo * radiance * wrapped * (1.0 - f0);
    vec3 specular = radiance * ggx(n, v, l, max(roughness, 0.18), f0) * 2.2;
    sum += diffuse + specular;
  }
  return sum * uEffectWeights.z;
}

float refractionDepth(vec4 packed) {
  return packed.a * ${REFRACTION_DEPTH_RANGE}.0;
}
`
