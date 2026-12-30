import { QUALITY_THRESHOLDS } from '../config/quality'
import type { QualityTier } from '../types/quality-tier'

export interface QualityState {
  tier: QualityTier
  elapsedMs: number
  frames: number
  /** Set once high proves too slow, so recovery cannot flip between tiers for ever. */
  highFailed: boolean
}

export const INITIAL_QUALITY_TIER: QualityTier = 'medium'
export const MAX_SAMPLE_DELTA_MS = 1_000

const RECOVERY_WINDOW_MS = Math.max(
  QUALITY_THRESHOLDS.downgradeWindowMs,
  QUALITY_THRESHOLDS.recoveryWindowMs,
)

export function createQualityState(
  tier: QualityTier = INITIAL_QUALITY_TIER,
): QualityState {
  return { tier, elapsedMs: 0, frames: 0, highFailed: false }
}

export function resetQualityWindow(state: QualityState): void {
  state.elapsedMs = 0
  state.frames = 0
}

/**
 * Adds one frame sample to the rolling window and applies sustained-FPS
 * hysteresis. Mutates the provided state to avoid allocations inside useFrame.
 * Returns the new tier when it changes, otherwise null.
 */
export function sampleQuality(
  state: QualityState,
  deltaMs: number,
): QualityTier | null {
  if (!Number.isFinite(deltaMs) || deltaMs <= 0 || deltaMs > MAX_SAMPLE_DELTA_MS) {
    return null
  }

  const elapsedMs = state.elapsedMs + deltaMs
  const frames = state.frames + 1
  const averageFps = (frames * 1_000) / elapsedMs
  const previousTier = state.tier
  let nextTier = previousTier

  if (elapsedMs >= QUALITY_THRESHOLDS.downgradeWindowMs) {
    if (nextTier !== 'low' && averageFps < QUALITY_THRESHOLDS.lowTierBelowFps) {
      nextTier = 'low'
    } else if (
      nextTier === 'high' &&
      averageFps < QUALITY_THRESHOLDS.mediumTierBelowFps
    ) {
      nextTier = 'medium'
    }
  }

  if (
    nextTier === previousTier &&
    elapsedMs >= QUALITY_THRESHOLDS.recoveryWindowMs &&
    averageFps >= QUALITY_THRESHOLDS.recoveryFps
  ) {
    if (nextTier === 'low') {
      nextTier = 'medium'
    } else if (nextTier === 'medium' && !state.highFailed) {
      nextTier = 'high'
    }
  }

  if (nextTier !== previousTier) {
    if (previousTier === 'high') {
      state.highFailed = true
    }

    state.tier = nextTier
    resetQualityWindow(state)
    return nextTier
  }

  if (elapsedMs >= RECOVERY_WINDOW_MS) {
    resetQualityWindow(state)
  } else {
    state.elapsedMs = elapsedMs
    state.frames = frames
  }

  return null
}
