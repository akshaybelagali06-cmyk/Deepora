import { DISPLAY_MAX_DEPTH_M, ZONES } from '../data/zones'
import type { Zone, ZoneId } from '../types/zone'

export interface ZoneScrollInterval {
  readonly zone: Zone
  readonly startProgress: number
  readonly endProgress: number
}

export interface RgbStop {
  readonly depth: number
  readonly r: number
  readonly g: number
  readonly b: number
}

// Mirrors src/styles/tokens.css depth stops in sRGB [0..255] for pure testing.
const DEPTH_COLOR_STOPS: readonly RgbStop[] = [
  { depth: 0, r: 0x68, g: 0xe8, b: 0xd8 },
  { depth: 200, r: 0x2a, g: 0xa2, b: 0x9a },
  { depth: 1_000, r: 0x18, g: 0x57, b: 0x61 },
  { depth: 4_000, r: 0x0c, g: 0x37, b: 0x42 },
  { depth: 6_000, r: 0x08, g: 0x25, b: 0x30 },
  { depth: DISPLAY_MAX_DEPTH_M, r: 0x02, g: 0x07, b: 0x0b },
]

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min
  }
  return Math.min(max, Math.max(min, value))
}

function buildZoneScrollIntervals(): readonly ZoneScrollInterval[] {
  const totalWeight = ZONES.reduce((sum, zone) => sum + zone.scrollWeight, 0)
  let cursor = 0

  return ZONES.map((zone, index) => {
    const startProgress = cursor
    const endProgress =
      index === ZONES.length - 1 ? 1 : cursor + zone.scrollWeight / totalWeight
    cursor = endProgress
    return { zone, startProgress, endProgress }
  })
}

export const ZONE_SCROLL_INTERVALS: readonly ZoneScrollInterval[] =
  buildZoneScrollIntervals()

export function clampProgress(progress: number): number {
  return clamp(progress, 0, 1)
}

export function clampDepth(depthMeters: number): number {
  return clamp(depthMeters, 0, DISPLAY_MAX_DEPTH_M)
}

/**
 * Maps normalized scroll progress [0..1] piecewise-linearly across the five
 * weighted zone intervals into ocean depth in metres [0..10935].
 */
export function scrollToDepth(progress: number): number {
  const p = clampProgress(progress)

  for (let index = 0; index < ZONE_SCROLL_INTERVALS.length; index += 1) {
    const interval = ZONE_SCROLL_INTERVALS[index]
    if (p <= interval.endProgress || index === ZONE_SCROLL_INTERVALS.length - 1) {
      const span = Math.max(interval.endProgress - interval.startProgress, 1e-6)
      const localT = clamp((p - interval.startProgress) / span, 0, 1)
      return (
        interval.zone.depthMin +
        localT * (interval.zone.depthMax - interval.zone.depthMin)
      )
    }
  }

  return DISPLAY_MAX_DEPTH_M
}

/**
 * Inverse of scrollToDepth for chapter navigation and programmatic jumps.
 */
export function depthToScroll(depthMeters: number): number {
  const depth = clampDepth(depthMeters)

  for (let index = 0; index < ZONE_SCROLL_INTERVALS.length; index += 1) {
    const interval = ZONE_SCROLL_INTERVALS[index]
    if (
      depth <= interval.zone.depthMax ||
      index === ZONE_SCROLL_INTERVALS.length - 1
    ) {
      const depthSpan = Math.max(interval.zone.depthMax - interval.zone.depthMin, 1)
      const localT = clamp((depth - interval.zone.depthMin) / depthSpan, 0, 1)
      return (
        interval.startProgress +
        localT * (interval.endProgress - interval.startProgress)
      )
    }
  }

  return 1
}

export function zoneStartProgress(zoneId: ZoneId): number {
  const interval = ZONE_SCROLL_INTERVALS.find((entry) => entry.zone.id === zoneId)
  return interval ? interval.startProgress : 0
}

export function depthToZone(depthMeters: number): Zone {
  const depth = clampDepth(depthMeters)

  for (let index = 0; index < ZONES.length - 1; index += 1) {
    if (depth < ZONES[index].depthMax) {
      return ZONES[index]
    }
  }

  return ZONES[ZONES.length - 1]
}

/**
 * Approximate hydrostatic pressure in standard atmospheres (~1 atm at surface +
 * ~1 atm per 10 m seawater column). Explicitly presented as approximate.
 */
export function depthToPressureAtm(depthMeters: number): number {
  const depth = clampDepth(depthMeters)
  return 1 + depth / 10
}

/**
 * Representative open-ocean temperature profile in degrees Celsius: warm mixed
 * upper layer (~22 C) cooling through a thermocline toward ~1.8 C at depth.
 * Approximate and never location-specific.
 */
export function depthToApproxTemperatureC(depthMeters: number): number {
  const depth = clampDepth(depthMeters)
  const mixedLayer = 1 - clamp(depth / 120, 0, 1) * 0.12
  const thermocline = Math.exp(-Math.max(depth - 40, 0) / 380)
  return 1.8 + 20.2 * thermocline * mixedLayer
}

/**
 * Normalized sunlight level [0..1]: 1 at surface, faint twilight below 200 m,
 * effectively 0 from 1,000 m downward.
 */
export function depthToLightLevel(depthMeters: number): number {
  const depth = clampDepth(depthMeters)
  if (depth >= 1_000) {
    return 0
  }
  const euphotic = Math.exp(-depth / 75)
  const cutoff = 1 - clamp((depth - 650) / 350, 0, 1)
  return clamp(euphotic * cutoff, 0, 1)
}

/**
 * Continuous monotonic world-Y descent coordinate for CameraRig.
 * Keeps 1:1 scale near the sunlit surface canopy, then compresses gracefully so
 * deep zones stay within crisp float32 precision and natural snow drift speeds.
 */
export function depthToSceneY(depthMeters: number): number {
  const depth = clampDepth(depthMeters)
  if (depth <= 60) {
    return 0.1 - depth * 0.55
  }
  if (depth <= 200) {
    return -32.9 - (depth - 60) * 0.35
  }
  if (depth <= 1_000) {
    return -81.9 - (depth - 200) * 0.12
  }
  return -177.9 - (depth - 1_000) * 0.025
}

/**
 * Continuous sRGB interpolation across the six depth color stops.
 */
export function depthToColorRgb(depthMeters: number): {
  r: number
  g: number
  b: number
} {
  const depth = clampDepth(depthMeters)

  for (let index = 0; index < DEPTH_COLOR_STOPS.length - 1; index += 1) {
    const current = DEPTH_COLOR_STOPS[index]
    const next = DEPTH_COLOR_STOPS[index + 1]
    if (depth <= next.depth) {
      const span = Math.max(next.depth - current.depth, 1)
      const factor = clamp((depth - current.depth) / span, 0, 1)
      return {
        r: Math.round(current.r + (next.r - current.r) * factor),
        g: Math.round(current.g + (next.g - current.g) * factor),
        b: Math.round(current.b + (next.b - current.b) * factor),
      }
    }
  }

  const last = DEPTH_COLOR_STOPS[DEPTH_COLOR_STOPS.length - 1]
  return { r: last.r, g: last.g, b: last.b }
}
