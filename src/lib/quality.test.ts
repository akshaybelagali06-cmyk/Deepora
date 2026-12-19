import { describe, expect, it } from 'vitest'
import { QUALITY_THRESHOLDS } from '../config/quality'
import {
  createQualityState,
  detectInitialQualityTier,
  INITIAL_QUALITY_TIER,
  MAX_SAMPLE_DELTA_MS,
  resetQualityWindow,
  sampleQuality,
} from './quality'

function feedFrames(
  state: ReturnType<typeof createQualityState>,
  fps: number,
  durationMs: number,
): ReturnType<typeof sampleQuality> {
  const frameMs = 1_000 / fps
  const frames = Math.floor(durationMs / frameMs)
  let change: ReturnType<typeof sampleQuality> = null

  for (let index = 0; index < frames; index += 1) {
    change = sampleQuality(state, frameMs)
    if (change !== null) {
      return change
    }
  }

  return change
}

describe('quality hysteresis', () => {
  it('starts at medium', () => {
    expect(createQualityState().tier).toBe(INITIAL_QUALITY_TIER)
    expect(INITIAL_QUALITY_TIER).toBe('medium')
  })

  it('does not downgrade on a short drop', () => {
    const state = createQualityState()

    expect(feedFrames(state, 10, QUALITY_THRESHOLDS.downgradeWindowMs - 500)).toBeNull()
    expect(state.tier).toBe('medium')
  })

  it('downgrades medium to low after sustained low FPS', () => {
    const state = createQualityState()

    expect(feedFrames(state, 20, QUALITY_THRESHOLDS.downgradeWindowMs + 1_000)).toBe(
      'low',
    )
    expect(state.tier).toBe('low')
    expect(state.elapsedMs).toBe(0)
    expect(state.frames).toBe(0)
  })

  it('keeps medium when sustained FPS is below recovery but above low', () => {
    const state = createQualityState()

    expect(
      feedFrames(state, 40, QUALITY_THRESHOLDS.recoveryWindowMs + 2_000),
    ).toBeNull()
    expect(state.tier).toBe('medium')
  })

  it('upgrades medium to high after sustained recovery FPS', () => {
    const state = createQualityState()

    expect(feedFrames(state, 60, QUALITY_THRESHOLDS.recoveryWindowMs + 1_000)).toBe(
      'high',
    )
    expect(state.tier).toBe('high')
  })

  it('steps low up to medium, not directly to high', () => {
    const state = createQualityState('low')

    expect(feedFrames(state, 60, QUALITY_THRESHOLDS.recoveryWindowMs + 1_000)).toBe(
      'medium',
    )
    expect(state.tier).toBe('medium')
  })

  it('downgrades high to medium below the medium threshold', () => {
    const state = createQualityState('high')

    expect(feedFrames(state, 40, QUALITY_THRESHOLDS.downgradeWindowMs + 1_000)).toBe(
      'medium',
    )
  })

  it('downgrades high directly to low below the low threshold', () => {
    const state = createQualityState('high')

    expect(feedFrames(state, 20, QUALITY_THRESHOLDS.downgradeWindowMs + 1_000)).toBe(
      'low',
    )
  })

  it('ignores non-finite, non-positive and oversized frame deltas', () => {
    const state = createQualityState()

    expect(sampleQuality(state, 0)).toBeNull()
    expect(sampleQuality(state, -16)).toBeNull()
    expect(sampleQuality(state, Number.NaN)).toBeNull()
    expect(sampleQuality(state, MAX_SAMPLE_DELTA_MS + 1)).toBeNull()
    expect(state.elapsedMs).toBe(0)
    expect(state.frames).toBe(0)
  })

  it('resets the rolling window without changing tier', () => {
    const state = createQualityState()
    state.elapsedMs = 400
    state.frames = 20

    resetQualityWindow(state)

    expect(state.tier).toBe('medium')
    expect(state.elapsedMs).toBe(0)
    expect(state.frames).toBe(0)
  })
})

describe('initial quality tier detection', () => {
  it('defaults to medium when capabilities are absent or mid/high', () => {
    expect(detectInitialQualityTier()).toBe('medium')
    expect(
      detectInitialQualityTier({
        hardwareConcurrency: 8,
        deviceMemory: 8,
        supportsHdrTargets: true,
      }),
    ).toBe('medium')
  })

  it('falls back to low when HDR render targets are unsupported', () => {
    expect(
      detectInitialQualityTier({
        hardwareConcurrency: 8,
        deviceMemory: 16,
        supportsHdrTargets: false,
      }),
    ).toBe('low')
  })

  it('falls back to low on low CPU core count or low device memory', () => {
    expect(detectInitialQualityTier({ hardwareConcurrency: 2 })).toBe('low')
    expect(detectInitialQualityTier({ deviceMemory: 2 })).toBe('low')
  })
})
