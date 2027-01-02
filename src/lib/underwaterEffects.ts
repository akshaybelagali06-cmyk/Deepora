import { clamp } from './depth'
import { daylightAt, waterGlowAt } from './environment'

/**
 * Art-directed weights for the enhanced underwater effects. They follow the
 * zone bands and are not measurements: sunlight effects dominate the upper
 * water, lamp and bioluminescence carry the dark zones.
 */
export interface DepthEffectWeights {
  caustics: number
  shadows: number
  shafts: number
  biolum: number
  refraction: number
}

const smoothstep = (edge0: number, edge1: number, value: number): number => {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

export function causticsWeightAt(depthM: number): number {
  if (depthM >= 1_000) return 0
  const lit = Math.exp(-Math.max(depthM, 0) / 180)
  return clamp(lit * (1 - smoothstep(200, 1_000, depthM)), 0, 1)
}

export function shadowWeightAt(depthM: number): number {
  if (depthM >= 900) return 0
  return clamp(daylightAt(depthM) * 1.4 * (1 - smoothstep(400, 900, depthM)), 0, 1)
}

export function shaftsWeightAt(depthM: number): number {
  return clamp(1 - Math.max(depthM, 0) / 190, 0, 1) ** 1.5
}

export function biolumWeightAt(depthM: number): number {
  if (depthM < 1_000) {
    return 0.25 + 0.75 * smoothstep(200, 1_000, depthM)
  }
  if (depthM <= 6_000) return 1
  return 1 - 0.15 * smoothstep(6_000, 10_935, depthM)
}

export function refractionWeightAt(depthM: number): number {
  // Screen-space distortion should not fade out whole in dark water; it reads
  // against the lamp and bioluminescence there. Open water brightness only
  // limits how much background there is to refract.
  return clamp(0.35 + 0.65 * waterGlowAt(depthM), 0, 1)
}

export function depthEffectWeightsAt(depthM: number): DepthEffectWeights {
  return {
    caustics: causticsWeightAt(depthM),
    shadows: shadowWeightAt(depthM),
    shafts: shaftsWeightAt(depthM),
    biolum: biolumWeightAt(depthM),
    refraction: refractionWeightAt(depthM),
  }
}
