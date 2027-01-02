import { BackSide, DoubleSide, ShaderMaterial, Vector3 } from 'three'
import { GROUND } from '../models/palette'
import type { GroundLook } from '../types/place'
import { WATER_LIGHT_GLSL } from './creatureShaders'
import { world } from './world'

const VERTEX = `
attribute vec3 aColor;
attribute vec4 aLook;
varying vec3 vColor;
varying vec2 vEdgeShade;
varying vec3 vLocal;
varying vec3 vLocalNormal;
varying vec3 vWorld;

void main() {
  vColor = aColor;
  vEdgeShade = aLook.yz;
  vLocal = position;
  vLocalNormal = normal;
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorld = worldPosition.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`

const FRAGMENT = `
${WATER_LIGHT_GLSL}
uniform mat4 modelMatrix;
uniform sampler2D uRockColor;
uniform sampler2D uRockRelief;
uniform sampler2D uMudColor;
uniform sampler2D uMudRelief;
uniform sampler2D uDetailNoise;
uniform vec3 uRock;
uniform vec3 uMud;
uniform float uCover;
uniform vec3 uGrain;
uniform vec3 uFeet;
uniform float uFeetSize;
uniform float uFade;
uniform float uLampShare;

varying vec3 vColor;
varying vec2 vEdgeShade;
varying vec3 vLocal;
varying vec3 vLocalNormal;
varying vec3 vWorld;

// Mean colour of the stone photograph, for surfaces that only borrow its relief.
const vec3 STONE = vec3(0.079, 0.074, 0.061);

void main() {
  // Edges fade into the water, and their last faint part breaks up so it hides nothing.
  float grit = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
  float edge = vEdgeShade.x;
  if (edge < 0.02 + 0.3 * grit) discard;
#ifdef FLOOR
  // The floor is not drawn from below, but it still hides the rocks that stand on it.
  float level = modelMatrix[3].y;
  if (cameraPosition.y < level && vWorld.y > level + 0.01) {
    float t = (level - cameraPosition.y) / (vWorld.y - cameraPosition.y);
    if (mix(cameraPosition.z, vWorld.z, t) < 1.4) discard;
  }
#endif

  vec3 v = normalize(cameraPosition - vWorld);
  mat3 turn = mat3(modelMatrix);
  vec3 local = normalize(vLocalNormal);
#ifdef OBJECT
  if (dot(turn * local, v) < 0.0) local = -local;
#else
  // Ground shapes are built inside out: their normals point into the rock.
  local = -local;
#endif

  // Stone from the front and the side, sediment from above.
  vec3 weight = pow(abs(local), vec3(3.0));
  weight /= weight.x + weight.y + weight.z;
  vec3 p = vLocal * uGrain.x;
  vec3 front = texture2D(uRockRelief, p.xy).rgb;
  vec3 side = texture2D(uRockRelief, p.zy).rgb;
  vec3 above = texture2D(uMudRelief, p.xz * 1.3).rgb;
  vec3 tilt = vec3(0.0);
  tilt.xy += (front.rg * 2.0 - 1.0) * weight.z;
  tilt.zy += (side.rg * 2.0 - 1.0) * weight.x;
  tilt.xz += (above.rg * 2.0 - 1.0) * weight.y * 0.8;
  vec3 n = normalize(turn * normalize(local + tilt * uGrain.y));

  vec4 cloud = texture2D(uDetailNoise, p.xz * 0.31 + p.y * 0.23);
  vec3 stone = texture2D(uRockColor, p.xy).rgb * weight.z +
    texture2D(uRockColor, p.zy).rgb * weight.x +
    texture2D(uRockColor, p.xz).rgb * weight.y;
  stone = mix(STONE, stone, uGrain.z) * uRock * vColor;
  vec3 silt = texture2D(uMudColor, p.xz * 1.3).rgb * uMud * (0.75 + 0.5 * cloud.r);
  // Sediment settles on level places and in hollows.
  float settled = uCover * smoothstep(0.35, 0.8,
    (turn * local).y / length(turn[0]) + (cloud.g - 0.5) * 0.5 + (front.b - 0.7) * 0.4);
  vec3 albedo = mix(stone, silt, settled);
  float roughness = mix(0.62, 0.92, settled);

  float shade = vEdgeShade.y;
  // Dim the light under the animal that stands here.
  vec3 fromFeet = vWorld - uFeet;
  fromFeet.y *= 2.5;
  float under = 1.0 - 0.55 * smoothstep(uFeetSize, uFeetSize * 0.15, length(fromFeet));

  vec3 toLamp = normalize(uLampPosition - vWorld);
  vec3 lamp = lampLight(vWorld) * uLampShare;
  float sunShadow = shadowVisibility(vWorld);
  float up = n.y * 0.5 + 0.5;
  vec3 day = uDay * (0.12 + 0.88 * up * up) * shade * sunShadow;
  vec3 causticColor = causticPattern(vWorld);
  day *= 1.0 + vec3(uCaustics * uEffectWeights.x) * causticColor *
    smoothstep(0.0, 0.8, n.y) * sunShadow;
  vec3 color = albedo * day * under;
  color += albedo * lamp * max(dot(n, toLamp), 0.0) * mix(shade, 1.0, 0.35) * mix(under, 1.0, 0.4);
  color += lamp * ggx(n, v, toLamp, roughness, 0.03) * shade;
  float facing = max(dot(n, v), 0.0);
  float fresnel = fresnelRoughness(facing, 0.03, roughness);
  vec3 ambient = waterAround(n) * albedo * 0.35;
  vec3 reflection = waterReflection(reflect(-v, n), roughness) * fresnel * 0.55;
  color += (ambient + reflection) * shade * under;
  color += localLighting(vWorld, n, v, albedo, roughness, 0.03) * shade;

  vec3 clear = exp(-uExtinction * distance(vWorld, cameraPosition));
  gl_FragColor = vec4(color * clear, dot(clear, vec3(0.3333))) * uFade * edge;
}
`

/** Rock, sediment and the metal and wood that lie on it. */
export function createGroundMaterial(
  look: GroundLook,
  scale: number,
  { object = false, floor = false } = {},
): ShaderMaterial {
  const { rock, mud, cover, grain } = GROUND[look]
  return new ShaderMaterial({
    defines: { ...(object && { OBJECT: '' }), ...(floor && { FLOOR: '' }) },
    uniforms: {
      ...world,
      uRock: { value: new Vector3(...rock) },
      uMud: { value: new Vector3(...mud) },
      uCover: { value: cover },
      uGrain: { value: new Vector3(grain[0] * scale, grain[1], grain[2]) },
      uFeet: { value: new Vector3() },
      uFeetSize: { value: 0.001 },
      uFade: { value: 0 },
      // Film crews bring extra lamps to a wreck.
      uLampShare: { value: object ? 3.8 : 1.35 },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    // From below the ground is open water, not a ceiling.
    side: object ? DoubleSide : BackSide,
    // Its edges fade into open water, but it still hides what is behind it.
    transparent: true,
    forceSinglePass: true,
    premultipliedAlpha: true,
    toneMapped: false,
  })
}
