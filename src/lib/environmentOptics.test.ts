import { Color } from 'three'
import { describe, expect, it } from 'vitest'
import {
  clampDepthMeters,
  computeExtinctionScale,
  computeShaftStrength,
  computeSnowAmbientFloor,
  computeSunStrength,
  computeTurbidityStrength,
  createDepthOpticsState,
  DISPLAY_MAX_DEPTH_M,
  SURFACE_OPTICAL_CUTOFF_M,
  updateDepthOpticsState,
  type DepthStopColors,
} from './environmentOptics'

const TEST_PALETTE: DepthStopColors = {
  surface: new Color('#68e8d8'),
  depth200: new Color('#2aa29a'),
  depth1000: new Color('#185761'),
  depth4000: new Color('#0c3742'),
  depth6000: new Color('#082530'),
  depth10935: new Color('#02070b'),
  textMuted: new Color('#adbfbe'),
}

describe('environmentOptics', () => {
  it('clamps depths safely to [0, DISPLAY_MAX_DEPTH_M]', () => {
    expect(clampDepthMeters(-50)).toBe(0)
    expect(clampDepthMeters(Number.NaN)).toBe(0)
    expect(clampDepthMeters(20_000)).toBe(DISPLAY_MAX_DEPTH_M)
    expect(clampDepthMeters(500)).toBe(500)
  })

  it('attenuates sun and shaft strength monotonically to zero', () => {
    const depths = [0, 50, 150, SURFACE_OPTICAL_CUTOFF_M, 500, 1_000, 6_000]
    for (let index = 1; index < depths.length; index += 1) {
      expect(computeSunStrength(depths[index])).toBeLessThanOrEqual(
        computeSunStrength(depths[index - 1]),
      )
      expect(computeShaftStrength(depths[index])).toBeLessThanOrEqual(
        computeShaftStrength(depths[index - 1]),
      )
    }

    expect(computeSunStrength(0)).toBe(1)
    expect(computeSunStrength(1_000)).toBe(0)
    expect(computeShaftStrength(0)).toBe(1)
    expect(computeShaftStrength(SURFACE_OPTICAL_CUTOFF_M)).toBe(0)
  })

  it('preserves a bounded non-zero marine snow visibility floor across deep zones', () => {
    for (const depth of [0, 200, 1_000, 4_000, 6_000, DISPLAY_MAX_DEPTH_M]) {
      const floor = computeSnowAmbientFloor(depth)
      expect(floor).toBeGreaterThan(0.1)
      expect(floor).toBeLessThanOrEqual(0.35)
    }
    expect(computeExtinctionScale(0)).toBe(1)
    expect(computeExtinctionScale(DISPLAY_MAX_DEPTH_M)).toBeGreaterThan(1)
    expect(computeTurbidityStrength(0)).toBe(1)
    expect(computeTurbidityStrength(DISPLAY_MAX_DEPTH_M)).toBeGreaterThanOrEqual(0.25)
    expect(computeTurbidityStrength(DISPLAY_MAX_DEPTH_M)).toBeLessThan(1)
  })

  it('darkens water column colors continuously from surface to Challenger Deep', () => {
    const state = createDepthOpticsState(TEST_PALETTE)
    const sampleDepths = [0, 200, 1_000, 4_000, 6_000, DISPLAY_MAX_DEPTH_M]
    let previousLuminance = Number.POSITIVE_INFINITY

    for (const depth of sampleDepths) {
      updateDepthOpticsState(state, depth, TEST_PALETTE)
      const lum =
        state.waterTopColor.r * 0.2126 +
        state.waterTopColor.g * 0.7152 +
        state.waterTopColor.b * 0.0722
      expect(lum).toBeLessThanOrEqual(previousLuminance + 1e-6)
      previousLuminance = lum
    }

    updateDepthOpticsState(state, DISPLAY_MAX_DEPTH_M, TEST_PALETTE)
    expect(state.waterTopColor.getHexString()).toBe(
      TEST_PALETTE.depth10935.getHexString(),
    )
    expect(state.waterDeepColor.getHexString()).toBe(
      TEST_PALETTE.depth10935.getHexString(),
    )
  })
})
