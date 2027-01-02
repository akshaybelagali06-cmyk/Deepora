import { REFRACTION_DEPTH_RANGE } from '../config/underwaterOptics'
import { WATER_LIGHT_GLSL } from './lightingShaders'

export { WATER_LIGHT_GLSL }

export const CREATURE_VERTEX_SHADER = `
attribute vec3 aColor;
attribute vec4 aLook;
attribute vec4 aMove;
attribute vec3 aKind;
#ifdef HAS_POSE
attribute vec3 aPose;
attribute vec3 aPoseNormal;
uniform float uPose;
#endif

uniform float uTime;
uniform vec4 uHunter;
uniform vec4 uWave;
uniform float uWaveUp;
uniform vec3 uFlap;
uniform vec3 uSway;
uniform vec2 uPulse;
uniform float uPulseAlongX;
uniform float uBend;
uniform vec3 uDrag;
uniform vec3 uPartPivot[2];
uniform vec3 uPartTurn[2];
uniform vec3 uPartShift[2];
uniform float uPartHide[2];
uniform vec3 uLampPosition;
uniform vec3 uLampDirection;
uniform float uLampPower;

varying vec3 vColor;
varying vec4 vLook;
varying vec3 vKind;
varying vec2 vUv;
varying vec3 vLocal;
varying vec3 vLocalNormal;
varying vec3 vWorld;
varying vec3 vNormal;

mat3 turn(vec3 a) {
  vec3 s = sin(a);
  vec3 c = cos(a);
  return mat3(c.z, s.z, 0.0, -s.z, c.z, 0.0, 0.0, 0.0, 1.0) *
    mat3(c.y, 0.0, -s.y, 0.0, 1.0, 0.0, s.y, 0.0, c.y) *
    mat3(1.0, 0.0, 0.0, 0.0, c.x, s.x, 0.0, -s.x, c.x);
}

void main() {
  vec3 p = position;
  vec3 n = normal;
  float offset = 0.0;

#ifdef USE_INSTANCING
  offset = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.98, 78.23, 37.72))) * 4375.5) * 6.28;
#endif

#ifdef HAS_POSE
  p = mix(p, aPose, uPose);
  n = normalize(mix(n, aPoseNormal, uPose) + vec3(0.0001));
#endif

  int part = int(aKind.y + 0.5) - 1;
  if (part >= 0) {
    mat3 r = turn(uPartTurn[part]);
    p = r * (p - uPartPivot[part]) * (1.0 - uPartHide[part]) + uPartPivot[part];
    p += uPartShift[part];
    n = r * n;
  }

  // Bells squeeze in and lengthen; mantles only squeeze.
  float squeeze = uPulse.x * aMove.z;
  if (uPulseAlongX > 0.5) {
    p.yz *= 1.0 - squeeze;
  } else {
    p.xz *= 1.0 - squeeze;
    p.y += squeeze * uPulse.y;
  }

  float beat = sin(uFlap.y + offset - aMove.w);
  p.y += beat * uFlap.x * aMove.y;
  p.x -= cos(uFlap.y + offset - aMove.w) * uFlap.x * uFlap.z * aMove.y;

  float loose = aMove.x;
  float w = uSway.y + aMove.w;
  p += loose * uSway.x * vec3(
    sin(w + p.y * uSway.z),
    0.35 * sin(w * 0.73 + p.x * uSway.z + 1.7),
    cos(w * 0.87 + (p.y + p.x) * uSway.z)
  );
  p += loose * uDrag;

  // The swimming wave grows from the head to the tail.
  float tail = clamp(0.5 - p.x, 0.0, 1.4);
  float envelope = 0.10 + 0.25 * tail + 0.85 * tail * tail;
  float angle = uWave.y * p.x + uWave.z + offset;
  float shift = uWave.x * envelope * sin(angle);
  float slope = uWave.x * envelope * uWave.y * cos(angle);
  float curve = uBend * p.x * abs(p.x);
  p.z += shift * (1.0 - uWaveUp) + curve;
  p.y += shift * uWaveUp;
  n = normalize(n - vec3(
    slope * mix(n.z, n.y, uWaveUp) + 2.0 * uBend * abs(p.x) * n.z, 0.0, 0.0
  ));

  vec4 local = vec4(p, 1.0);
#ifdef USE_INSTANCING
  local = instanceMatrix * local;
  n = mat3(instanceMatrix) * n;
#endif
  vec4 worldPosition = modelMatrix * local;

#ifdef USE_INSTANCING
  // Each one keeps its own place in the group, but never quite still.
  worldPosition.xyz += step(0.001, length(instanceMatrix[3].xyz)) * vec3(
    0.10 * sin(uTime * 0.7 + offset * 3.0),
    0.06 * sin(uTime * 0.9 + offset * 5.0),
    0.08 * cos(uTime * 0.6 + offset * 2.0)
  );
  // A school opens around the lamp beam and closes behind it. Its leader stays.
  float follows = step(0.001, length(instanceMatrix[3].xyz));
  vec3 centre = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;
  vec3 ray = centre - uLampPosition;
  vec3 away = ray - uLampDirection * dot(ray, uLampDirection);
  float gap = length(away);
  worldPosition.xyz += follows * away / max(gap, 0.05) *
    0.9 * exp(-gap * gap * 0.9) * (0.35 + 0.65 * min(uLampPower, 1.0));
  // It bursts away from a hunter and closes again once the hunter has passed.
  vec3 flee = centre - uHunter.xyz;
  float reach = length(flee * vec3(0.7, 1.0, 1.0));
  worldPosition.xyz += follows * flee / max(length(flee), 0.05) *
    1.5 * exp(-reach * reach * 0.8) * uHunter.w;
#endif

  vColor = aColor;
  vLook = aLook;
  vKind = aKind;
  vUv = uv;
  vLocal = position;
  vLocalNormal = normal;
  vWorld = worldPosition.xyz;
  vNormal = mat3(modelMatrix) * n;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`

export const CREATURE_FRAGMENT_SHADER = `
${WATER_LIGHT_GLSL}
uniform sampler2D uSkinDetail;
uniform sampler2D uDetailNoise;
uniform vec4 uSkin;
uniform vec4 uFlash;
uniform vec3 uFlashColor;
uniform vec3 uTint;
uniform float uGlow;
#ifdef HAS_MAP
uniform sampler2D uMap;
#endif
#ifdef DUGONG_SKIN
uniform sampler2D uNormalMap;
uniform sampler2D uRoughnessMap;
#endif
uniform float uFade;

varying vec3 vColor;
varying vec4 vLook;
varying vec3 vKind;
varying vec2 vUv;
varying vec3 vLocal;
varying vec3 vLocalNormal;
varying vec3 vWorld;
varying vec3 vNormal;

// uSkin: detail scale, bump height, marks amount, roughness.

vec3 detail(vec2 uv) {
  return texture2D(uSkinDetail, uv).rgb;
}

vec3 sampleSkin(vec3 p, vec3 weight) {
  // Scales run along the body, so the texture's v axis follows x.
  return detail(p.yx) * weight.z + detail(p.zx) * weight.y + detail(p.yz) * weight.x;
}

float reliefOf(vec3 skin, float kind) {
  return kind < 0.5 ? skin.r : kind < 1.5 ? skin.b * 0.35
    : kind < 2.5 ? skin.g : skin.b * 0.6 + skin.g * 0.3;
}

// Tilts the normal by how the height changes towards the next pixel right and up.
vec3 bump(vec3 n, vec2 change) {
  vec3 dx = dFdx(vWorld);
  vec3 dy = dFdy(vWorld);
  vec3 r1 = cross(dy, n);
  vec3 r2 = cross(n, dx);
  float det = dot(dx, r1);
  vec3 gradient = sign(det) * (change.x * r1 + change.y * r2) / max(abs(det), 1e-9);
  float steep = length(gradient);
  return normalize(n - gradient * min(1.0, 1.2 / max(steep, 1e-6)));
}

#ifdef DUGONG_SKIN
// Tangent frame from the pixel derivatives of position and UV, so the scanned
// skin needs no extra tangent attribute and follows the swimming bend.
mat3 cotangentFrame(vec3 n, vec3 p, vec2 uv) {
  vec3 dx = dFdx(p);
  vec3 dy = dFdy(p);
  vec2 du = dFdx(uv);
  vec2 dv = dFdy(uv);
  vec3 dyPerp = cross(dy, n);
  vec3 dxPerp = cross(n, dx);
  vec3 t = dyPerp * du.x + dxPerp * dv.x;
  vec3 b = dyPerp * du.y + dxPerp * dv.y;
  float inv = inversesqrt(max(max(dot(t, t), dot(b, b)), 1e-12));
  return mat3(t * inv, b * inv, n);
}
#endif

void main() {
  float kind = floor(vKind.x + 0.5);
  float glow = vLook.x;
  float alpha = vLook.y;
  float wet = vLook.z;
  float thin = vLook.w;

  vec3 v = normalize(cameraPosition - vWorld);
  // Some scans have points without a direction; those face the camera.
  vec3 n = length(vNormal) > 1e-4 ? normalize(vNormal) : v;
  if (dot(n, v) < 0.0) n = -n;
  vec3 smoothNormal = n;

  vec3 albedo = vColor * uTint;
  float roughness = uSkin.w;
#ifdef HAS_MAP
  // Scanned and painted skins carry their own colour; relief follows its brightness.
  vec3 painted = texture2D(uMap, vUv).rgb;
#ifdef DUGONG_SKIN
  // Grade the scan toward a warm grey back and cooler shaded flanks.
  albedo = pow(albedo * painted * vec3(0.92, 0.78, 0.66), vec3(1.12));
  float underside = 1.0 - smoothstep(-0.16, 0.06, vLocal.y);
  albedo *= mix(vec3(1.0), vec3(0.42, 0.5, 0.56), underside * 0.9);
#else
  albedo *= painted;
  if (kind < 3.5) {
    const vec3 GREY = vec3(0.3, 0.5, 0.2);
    float grain = sqrt(dot(painted, GREY));
    n = bump(n, uSkin.y * vec2(
      sqrt(dot(texture2D(uMap, vUv + dFdx(vUv)).rgb, GREY)) - grain,
      sqrt(dot(texture2D(uMap, vUv + dFdy(vUv)).rgb, GREY)) - grain
    ));
    roughness = clamp(roughness + (grain - 0.4) * 0.3, 0.15, 1.0);
  }
#endif
#endif
#ifdef DUGONG_SKIN
  vec3 tangentNormal = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;
  tangentNormal.xy *= 1.8;
  n = normalize(cotangentFrame(n, vWorld, vUv) * normalize(tangentNormal));
  roughness = clamp(texture2D(uRoughnessMap, vUv).g * 0.58, 0.08, 1.0);
#endif
  float f0 = 0.035;

#ifndef HAS_MAP
  if (kind < 3.5) {
    vec3 weight = pow(abs(normalize(vLocalNormal)), vec3(4.0));
    weight /= weight.x + weight.y + weight.z;
    vec3 p = vLocal * uSkin.x;
    float height = reliefOf(sampleSkin(p, weight), kind);
    n = bump(n, uSkin.y * vec2(
      reliefOf(sampleSkin(p + dFdx(p), weight), kind) - height,
      reliefOf(sampleSkin(p + dFdy(p), weight), kind) - height
    ));
    vec4 cloud = texture2D(uDetailNoise, vLocal.xy * 1.9 + vLocal.z * 1.3);
    vec4 fine = texture2D(uDetailNoise, vLocal.xz * 7.0 + vLocal.y * 5.0);
    // Uneven pigment, darker creases, and pale scratches picked up over a lifetime.
    albedo *= 0.72 + 0.4 * cloud.r + 0.22 * (height - 0.5) + 0.22 * (fine.g - 0.5);
    float scratch = smoothstep(0.62, 0.7, texture2D(uDetailNoise,
      vLocal.xy * vec2(1.3, 9.0) + cloud.b * 0.35).b) * smoothstep(0.5, 0.75, cloud.g);
    albedo = mix(albedo, albedo * 1.4 + 0.10, scratch * uSkin.z);
    roughness = clamp(roughness + (fine.b - 0.5) * 0.22 - (height - 0.5) * 0.12, 0.12, 1.0);
  }
#endif
  roughness = mix(roughness, 0.16, wet * wet);

  float facing = max(dot(n, v), 0.0);
  float edge = pow(1.0 - facing, 3.0);
  vec3 toLamp = normalize(uLampPosition - vWorld);
  vec3 lamp = lampLight(vWorld);
  float sunShadow = shadowVisibility(vWorld);
  float up = n.y * 0.5 + 0.5;
  vec3 day = uDay * (0.24 + 0.76 * up * up) * sunShadow;
  vec3 causticColor = causticPattern(vWorld);
  day *= 1.0 + vec3(uCaustics * uEffectWeights.x) * causticColor *
    smoothstep(-0.1, 0.8, n.y) * sunShadow;
  vec3 around = waterReflection(reflect(-v, n), roughness);
  float fresnel = fresnelRoughness(facing, f0, roughness);

  vec3 color;

  if (kind > 3.5 && kind < 4.5) {
    // Eye: a flat iris behind a clear, curved cornea, so the pupil shifts as you move.
    float r = vUv.x * 2.0;
    vec3 axisView = v - smoothNormal * dot(v, smoothNormal);
    r += 0.16 * length(axisView) * (1.0 - smoothstep(0.7, 1.2, r));
    float pupil = 1.0 - smoothstep(thin * 0.82, thin * 0.92, r);
    float fibres = texture2D(uDetailNoise, vec2(vUv.y * 5.0, r * 0.35)).g;
    vec3 iris = vColor * (0.45 + 1.1 * fibres) * (1.0 - 0.6 * smoothstep(0.62, 0.86, r));
    vec3 rim = mix(iris, vColor * 0.06, smoothstep(0.78, 0.92, r));
    vec3 inner = mix(rim, vec3(0.002), pupil);
    float straight = max(dot(v, toLamp), 0.0);
    // Light returned from the back of the eye, as seen in torch-lit animals.
    vec3 shine = vColor * pupil * pow(straight, 24.0) * 0.5;
    color = inner * (day + lamp * (0.25 + 0.75 * max(dot(smoothNormal, toLamp), 0.0)));
    color += shine * lamp;
    color += lamp * ggx(smoothNormal, v, toLamp, 0.13, 0.05) * 1.4;
    color += waterReflection(reflect(-v, smoothNormal), 0.08) * (0.05 + 0.6 * edge);
    alpha = 1.0;
  } else if (kind > 5.5) {
    // Jelly: clear in the middle, brighter where we look through more of it.
    float shell = 1.0 - pow(facing, 0.75);
    float wrap = 0.45 + 0.55 * abs(dot(n, toLamp));
    float through = pow(max(dot(-v, toLamp), 0.0), 3.0);
    vec3 lit = day * 1.15 + lamp * (wrap + through * 1.5);
    color = albedo * lit * (0.55 + 0.75 * shell);
    color += lamp * ggx(n, v, toLamp, 0.2, 0.03) * 0.5 +
      around * fresnel * 0.65 + rimScatter(n, v, albedo, roughness, 0.35);
    alpha = clamp(alpha + (1.0 - alpha) * shell * 0.62, 0.0, 1.0) *
      (0.82 + 0.3 * texture2D(uDetailNoise, vLocal.xy * 1.7 + vLocal.z).r);
  } else {
#ifdef DUGONG_SKIN
    // Dugong: wrapped soft skin diffuse, water fill light and a wet coat response.
    vec3 upVector = vec3(0.0, 1.0, 0.0);
    float nl = max(dot(n, toLamp), 0.0);
    float wrap = 0.3;
    float diffuse = max((nl + wrap) / (1.0 + wrap), 0.0);
    float through = thin * pow(max(dot(-v, toLamp), 0.0), 3.0);
    vec3 bleed = mix(vec3(1.0), vec3(1.2, 0.86, 0.72), 0.32 * (1.0 - nl));
    // A warm balance keeps the scan's grey-brown skin from turning pure teal.
    vec3 warmDay = day * vec3(1.14, 0.95, 0.78);
    color = albedo * (lamp * (diffuse + through * 0.7) * bleed + warmDay);
    vec3 fill = mix(uWaterSide, uWaterUp, max(n.y, 0.0));
    color += albedo * fill * (0.08 + 0.12 * max(n.y, 0.0));
    color += lamp * ggx(n, v, toLamp, roughness, f0) * 2.4;
    color += lamp * ggx(n, v, toLamp, clamp(roughness * 0.42, 0.08, 0.24), 0.02) * 0.7;
    color += uDay * ggx(n, v, upVector, max(roughness, 0.22), f0) * 1.1;
    color += around * fresnel * (1.0 - 0.72 * roughness);
    color += fill * pow(1.0 - facing, 4.0) * (0.12 + 0.22 * (1.0 - roughness));
    color += rimScatter(n, v, albedo, roughness, 0.45);
#else
    float nl = dot(n, toLamp);
    // Light bleeds a little past the shadow edge through flesh, further through fins.
    float soft = mix(0.16, 0.5, thin);
    vec3 diffuse = vec3(max((nl + soft) / (1.0 + soft), 0.0));
    diffuse += thin * 0.5 * max(-nl, 0.0);
    vec3 bleed = mix(vec3(1.0), vec3(1.25, 0.82, 0.7), 0.35 * (1.0 - max(nl, 0.0)));
    color = albedo * (lamp * diffuse * bleed + day);
    color += albedo * uDay * thin * 0.55 * max(-n.y, 0.0);
    color += lamp * ggx(n, v, toLamp, roughness, f0) * 2.2;
    color += uDay * ggx(n, v, vec3(0.0, 1.0, 0.0), max(roughness, 0.3), f0) * 0.8;
    color += around * fresnel * (1.0 - 0.35 * roughness);
    color += rimScatter(n, v, albedo, roughness, 0.4);
#endif

    if (kind > 4.5) {
      // Comb rows split white light into moving bands of colour.
      float band = vKind.z * 9.0 - uTime * 0.9 + dot(v, vec3(3.0, 1.0, 2.0));
      vec3 rainbow = 0.5 + 0.5 * cos(6.283 * (band + vec3(0.0, 0.33, 0.67)));
      color += rainbow * rainbow * (lamp * 1.5 + uDay * 0.9) * (0.35 + 0.65 * sin(band * 14.0) * sin(band * 14.0));
    }
  }

  color += localLighting(vWorld, n, v, albedo, roughness, f0);

#ifdef CLEAR_BODY
  if (uRefractionStrength > 0.001 && uEffectWeights.w > 0.001) {
    vec2 screenUv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
    float ownDepth = clamp(
      -(viewMatrix * vec4(vWorld, 1.0)).z,
      0.0,
      ${(REFRACTION_DEPTH_RANGE - 0.5).toFixed(1)}
    );
    vec2 viewNormal = vec2(dot(n, uCameraRight), dot(n, uCameraUp));
    vec2 refractedUv = clamp(
      screenUv + viewNormal * (0.055 / (1.0 + ownDepth * 0.12)),
      vec2(0.001),
      vec2(0.999)
    );
    vec4 background = texture2D(uRefractionMap, refractedUv);
    float behind = ownDepth + 0.15;
    if (background.a * ${REFRACTION_DEPTH_RANGE}.0 <= behind) {
      vec4 straight = texture2D(uRefractionMap, screenUv);
      background = straight.a * ${REFRACTION_DEPTH_RANGE}.0 > behind
        ? straight
        : vec4(0.0);
    }
    color += background.rgb * (0.42 + 0.58 * albedo) *
      uRefractionStrength * uEffectWeights.w * 0.6;
  }
#endif

  float wave = uFlash.x * smoothstep(1.0 - uFlash.w, 1.0,
    1.0 - abs(fract(vKind.z * uFlash.z - uFlash.y + 0.5) - 0.5) * 2.0);
  color += glow * (vColor * uGlow + uFlashColor * wave);

#ifdef DUGONG_SKIN
  float range = distance(vWorld, cameraPosition);
  vec3 clear = exp(-uExtinction * range * 1.06);
  // Water between diver and skin scatters ambient light into view.
  float veil = (1.0 - exp(-range * 0.05)) * uFade;
  vec3 scatter = (uWaterSide * 0.55 + uWaterUp * 0.45) *
    (uDay * 0.22 + lamp * 0.16);
  alpha *= uFade;
  float transmission = dot(clear, vec3(0.3333));
  float coverage = clamp(transmission + (1.0 - transmission) * veil, 0.0, 1.0);
  gl_FragColor = vec4((color * clear + scatter * veil) * alpha, alpha * coverage);
#else
  vec3 clear = exp(-uExtinction * distance(vWorld, cameraPosition));
  alpha *= uFade;
  gl_FragColor = vec4(color * clear * alpha, alpha * dot(clear, vec3(0.3333)));
#endif
}
`
