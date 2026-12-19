import type { QualityTier } from '../types/quality-tier'

export interface QualitySettings {
  devicePixelRatioMax: number
  particleCount: number
  shadows: boolean
}

export const QUALITY_SETTINGS = {
  high: {
    devicePixelRatioMax: 1.5,
    particleCount: 5_000,
    shadows: false,
  },
  medium: {
    devicePixelRatioMax: 1.25,
    particleCount: 2_500,
    shadows: false,
  },
  low: {
    devicePixelRatioMax: 1,
    particleCount: 1_000,
    shadows: false,
  },
} as const satisfies Record<QualityTier, QualitySettings>

export const QUALITY_THRESHOLDS = {
  mediumTierBelowFps: 50,
  lowTierBelowFps: 30,
  downgradeWindowMs: 5_000,
  recoveryWindowMs: 10_000,
  recoveryFps: 55,
} as const
