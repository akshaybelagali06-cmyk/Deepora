import type { QualityTier } from '../types/quality-tier'

export interface SceneQualitySettings {
  hdrTarget: boolean
  volumetricResolutionScale: number
  volumetricSteps: number
  /** Smooth edges on the scene target. */
  samples: number
  bloom: boolean
}

export const SCENE_QUALITY_SETTINGS = {
  high: {
    hdrTarget: true,
    volumetricResolutionScale: 0.36,
    volumetricSteps: 22,
    samples: 4,
    bloom: true,
  },
  medium: {
    hdrTarget: true,
    volumetricResolutionScale: 0.28,
    volumetricSteps: 14,
    samples: 4,
    bloom: true,
  },
  low: {
    hdrTarget: false,
    volumetricResolutionScale: 0.2,
    volumetricSteps: 8,
    samples: 2,
    bloom: false,
  },
} as const satisfies Record<QualityTier, SceneQualitySettings>
