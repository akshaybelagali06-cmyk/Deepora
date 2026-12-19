import { describe, expect, it } from 'vitest'
import { DISPLAY_MAX_DEPTH_M, ZONES } from '../data/zones'
import {
  clampProgress,
  depthToApproxTemperatureC,
  depthToColorRgb,
  depthToLightLevel,
  depthToPressureAtm,
  depthToSceneY,
  depthToScroll,
  depthToZone,
  scrollToDepth,
  ZONE_SCROLL_INTERVALS,
  zoneStartProgress,
} from './depth'

describe('depth mapping and zones', () => {
  it('uses 18/20/26/14/22 scroll weights summing to 100%', () => {
    expect(ZONES.map((zone) => zone.scrollWeight)).toEqual([18, 20, 26, 14, 22])
    const totalWeight = ZONES.reduce((sum, zone) => sum + zone.scrollWeight, 0)
    expect(totalWeight).toBe(100)

    expect(ZONE_SCROLL_INTERVALS[0].startProgress).toBe(0)
    expect(ZONE_SCROLL_INTERVALS[ZONE_SCROLL_INTERVALS.length - 1].endProgress).toBe(1)

    for (let index = 1; index < ZONE_SCROLL_INTERVALS.length; index += 1) {
      expect(ZONE_SCROLL_INTERVALS[index].startProgress).toBeCloseTo(
        ZONE_SCROLL_INTERVALS[index - 1].endProgress,
        10,
      )
    }
  })

  it('clamps progress safely and hits exact zone depth boundaries', () => {
    expect(clampProgress(-0.5)).toBe(0)
    expect(clampProgress(1.5)).toBe(1)
    expect(clampProgress(Number.NaN)).toBe(0)

    expect(scrollToDepth(-1)).toBe(0)
    expect(scrollToDepth(0)).toBe(0)
    expect(scrollToDepth(0.18)).toBeCloseTo(200, 6)
    expect(scrollToDepth(0.38)).toBeCloseTo(1_000, 6)
    expect(scrollToDepth(0.64)).toBeCloseTo(4_000, 6)
    expect(scrollToDepth(0.78)).toBeCloseTo(6_000, 6)
    expect(scrollToDepth(1)).toBe(DISPLAY_MAX_DEPTH_M)
    expect(scrollToDepth(2)).toBe(DISPLAY_MAX_DEPTH_M)
  })

  it('is strictly monotonic across progress and round-trips depthToScroll', () => {
    let prevDepth = -1
    let prevY = Number.POSITIVE_INFINITY

    for (let step = 0; step <= 100; step += 1) {
      const progress = step / 100
      const depth = scrollToDepth(progress)
      const sceneY = depthToSceneY(depth)
      expect(depth).toBeGreaterThan(prevDepth)
      expect(sceneY).toBeLessThan(prevY)
      expect(depthToScroll(depth)).toBeCloseTo(progress, 6)
      prevDepth = depth
      prevY = sceneY
    }
  })

  it('maps every depth boundary to the expected pelagic zone', () => {
    expect(depthToZone(-10).id).toBe('epipelagic')
    expect(depthToZone(0).id).toBe('epipelagic')
    expect(depthToZone(199.9).id).toBe('epipelagic')
    expect(depthToZone(200).id).toBe('mesopelagic')
    expect(depthToZone(999.9).id).toBe('mesopelagic')
    expect(depthToZone(1_000).id).toBe('bathypelagic')
    expect(depthToZone(3_999.9).id).toBe('bathypelagic')
    expect(depthToZone(4_000).id).toBe('abyssopelagic')
    expect(depthToZone(5_999.9).id).toBe('abyssopelagic')
    expect(depthToZone(6_000).id).toBe('hadalpelagic')
    expect(depthToZone(DISPLAY_MAX_DEPTH_M).id).toBe('hadalpelagic')
    expect(depthToZone(20_000).id).toBe('hadalpelagic')

    expect(zoneStartProgress('mesopelagic')).toBeCloseTo(0.18, 6)
    expect(zoneStartProgress('hadalpelagic')).toBeCloseTo(0.78, 6)
  })

  it('computes bounded pressure, representative temperature, light, and continuous color', () => {
    expect(depthToPressureAtm(0)).toBe(1)
    expect(depthToPressureAtm(1_000)).toBe(101)
    expect(depthToPressureAtm(DISPLAY_MAX_DEPTH_M)).toBeCloseTo(1_094.5, 4)

    expect(depthToApproxTemperatureC(0)).toBeGreaterThan(18)
    expect(depthToApproxTemperatureC(DISPLAY_MAX_DEPTH_M)).toBeGreaterThan(0)
    expect(depthToApproxTemperatureC(DISPLAY_MAX_DEPTH_M)).toBeLessThan(3)

    expect(depthToLightLevel(0)).toBe(1)
    expect(depthToLightLevel(200)).toBeLessThan(0.1)
    expect(depthToLightLevel(1_000)).toBe(0)

    const justBefore200 = depthToColorRgb(199.9)
    const at200 = depthToColorRgb(200)
    expect(Math.abs(justBefore200.r - at200.r)).toBeLessThanOrEqual(1)
    expect(Math.abs(justBefore200.g - at200.g)).toBeLessThanOrEqual(1)
    expect(Math.abs(justBefore200.b - at200.b)).toBeLessThanOrEqual(1)

    expect(depthToColorRgb(0)).toEqual({ r: 0x68, g: 0xe8, b: 0xd8 })
    expect(depthToColorRgb(DISPLAY_MAX_DEPTH_M)).toEqual({ r: 0x02, g: 0x07, b: 0x0b })
  })
})
