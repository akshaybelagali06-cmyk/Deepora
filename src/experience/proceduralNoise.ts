/**
 * Pure GPU procedural noise shared by water, creatures, ground and volumes.
 * The octave loop is bounded by MAX_NOISE_OCTAVES; uNoiseOctaves trims it per
 * quality tier without recompiling the material.
 */
export const MAX_NOISE_OCTAVES = 4

export const PROCEDURAL_NOISE_GLSL = `
float dHash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float dNoise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = dHash(i);
  float n100 = dHash(i + vec3(1.0, 0.0, 0.0));
  float n010 = dHash(i + vec3(0.0, 1.0, 0.0));
  float n110 = dHash(i + vec3(1.0, 1.0, 0.0));
  float n001 = dHash(i + vec3(0.0, 0.0, 1.0));
  float n101 = dHash(i + vec3(1.0, 0.0, 1.0));
  float n011 = dHash(i + vec3(0.0, 1.0, 1.0));
  float n111 = dHash(i + vec3(1.0, 1.0, 1.0));
  float x00 = mix(n000, n100, f.x);
  float x10 = mix(n010, n110, f.x);
  float x01 = mix(n001, n101, f.x);
  float x11 = mix(n011, n111, f.x);
  return mix(mix(x00, x10, f.y), mix(x01, x11, f.y), f.z);
}

float dFbm3(vec3 p, float octaves) {
  float sum = 0.0;
  float amplitude = 0.5;
  float norm = 0.0;
  for (int i = 0; i < ${MAX_NOISE_OCTAVES}; i += 1) {
    if (float(i) >= octaves) break;
    sum += dNoise3(p) * amplitude;
    norm += amplitude;
    p = p * 2.03 + vec3(7.1, 3.7, 5.3);
    amplitude *= 0.5;
  }
  return sum / max(norm, 0.001);
}

float dFbm2(vec2 p, float octaves) {
  return dFbm3(vec3(p, 0.37), octaves);
}
`
