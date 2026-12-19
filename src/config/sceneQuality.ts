import type { QualityTier } from '../types/quality-tier'

export interface SceneQualitySettings {
  hdrTarget: boolean
  volumetricResolutionScale: number
  volumetricSteps: number
}

export const SCENE_QUALITY_SETTINGS = {
  high: {
    hdrTarget: true,
    volumetricResolutionScale: 0.36,
    volumetricSteps: 22,
  },
  medium: {
    hdrTarget: true,
    volumetricResolutionScale: 0.28,
    volumetricSteps: 14,
  },
  low: {
    hdrTarget: false,
    volumetricResolutionScale: 0.2,
    volumetricSteps: 8,
  },
} as const satisfies Record<QualityTier, SceneQualitySettings>
