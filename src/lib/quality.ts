import { QUALITY_THRESHOLDS } from '../config/quality'
import type { QualityTier } from '../types/quality-tier'

export interface QualityState {
  tier: QualityTier
  elapsedMs: number
  frames: number
}

export const INITIAL_QUALITY_TIER: QualityTier = 'medium'
export const MAX_SAMPLE_DELTA_MS = 1_000

export interface DeviceQualityCapabilities {
  hardwareConcurrency?: number
  deviceMemory?: number
  supportsHdrTargets?: boolean
}

const LOW_CORE_THRESHOLD = 2
const LOW_MEMORY_GB_THRESHOLD = 2

/**
 * Selects a conservative starting quality tier using safe, non-fingerprinting
 * device hints. Defaults to 'medium' and lets sustained-FPS hysteresis promote
 * capable hardware to 'high' after real frame sampling.
 */
export function detectInitialQualityTier(
  capabilities: DeviceQualityCapabilities = {},
): QualityTier {
  const { hardwareConcurrency, deviceMemory, supportsHdrTargets } = capabilities

  if (supportsHdrTargets === false) {
    return 'low'
  }

  if (
    typeof hardwareConcurrency === 'number' &&
    hardwareConcurrency > 0 &&
    hardwareConcurrency <= LOW_CORE_THRESHOLD
  ) {
    return 'low'
  }

  if (
    typeof deviceMemory === 'number' &&
    deviceMemory > 0 &&
    deviceMemory <= LOW_MEMORY_GB_THRESHOLD
  ) {
    return 'low'
  }

  return INITIAL_QUALITY_TIER
}

export function readBrowserQualityCapabilities(): DeviceQualityCapabilities {
  if (typeof navigator === 'undefined') {
    return {}
  }

  const nav = navigator as Navigator & { deviceMemory?: number }
  return {
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemory: nav.deviceMemory,
  }
}

const RECOVERY_WINDOW_MS = Math.max(
  QUALITY_THRESHOLDS.downgradeWindowMs,
  QUALITY_THRESHOLDS.recoveryWindowMs,
)

export function createQualityState(
  tier: QualityTier = INITIAL_QUALITY_TIER,
): QualityState {
  return { tier, elapsedMs: 0, frames: 0 }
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
    } else if (nextTier === 'medium') {
      nextTier = 'high'
    }
  }

  if (nextTier !== previousTier) {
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
