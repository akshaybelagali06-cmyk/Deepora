import type { QualityTier } from '../types/quality-tier'

export interface SceneQualitySettings {
  hdrTarget: boolean
  volumetricResolutionScale: number
  volumetricSteps: number
  /** Smooth edges on the scene target. */
  samples: number
  bloom: boolean
  /** Octaves in shared procedural noise. */
  noiseOctaves: number
  /** Chromatic/layer taps in projected caustics. */
  causticSamples: number
  /** Resolution of the sun shadow depth map; 0 disables it. */
  shadowMapSize: number
  /** PCF taps used when filtering sun shadows. */
  shadowTaps: number
  /** Extra environment reflection samples. */
  reflectionSamples: number
  refraction: boolean
  refractionScale: number
  /** Maximum active bioluminescent lights per frame. */
  localLightCount: number
}

export const SCENE_QUALITY_SETTINGS = {
  high: {
    hdrTarget: true,
    volumetricResolutionScale: 0.36,
    volumetricSteps: 22,
    samples: 4,
    bloom: true,
    noiseOctaves: 4,
    causticSamples: 3,
    shadowMapSize: 1024,
    shadowTaps: 12,
    reflectionSamples: 2,
    refraction: true,
    refractionScale: 1,
    localLightCount: 6,
  },
  medium: {
    hdrTarget: true,
    volumetricResolutionScale: 0.28,
    volumetricSteps: 14,
    samples: 4,
    bloom: true,
    noiseOctaves: 3,
    causticSamples: 2,
    shadowMapSize: 512,
    shadowTaps: 6,
    reflectionSamples: 1,
    refraction: true,
    refractionScale: 0.5,
    localLightCount: 4,
  },
  low: {
    hdrTarget: false,
    volumetricResolutionScale: 0.2,
    volumetricSteps: 8,
    samples: 2,
    bloom: false,
    noiseOctaves: 2,
    causticSamples: 1,
    shadowMapSize: 0,
    shadowTaps: 0,
    reflectionSamples: 1,
    refraction: false,
    refractionScale: 0,
    localLightCount: 2,
  },
} as const satisfies Record<QualityTier, SceneQualitySettings>
