import { DISPLAY_MAX_DEPTH_M, ZONES } from '../data/zones'
import type { Zone } from '../types/zone'

/** One point of the descent: a distance travelled by the camera and the depth there. */
export interface DepthKnot {
  y: number
  depthM: number
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/** Interpolates a table sorted by `from`; both columns must never decrease. */
function interpolate(
  knots: readonly DepthKnot[],
  value: number,
  from: keyof DepthKnot,
  to: keyof DepthKnot,
): number {
  let low = 0
  let high = knots.length - 1

  while (high - low > 1) {
    const middle = (low + high) >> 1
    if (knots[middle][from] <= value) low = middle
    else high = middle
  }

  const a = knots[low]
  const b = knots[high]
  const t = clamp((value - a[from]) / (b[from] - a[from]), 0, 1)
  return a[to] + (b[to] - a[to]) * t
}

/** The single scroll-to-depth conversion. `progress` is 0 at the surface, 1 at the bottom. */
export function scrollToDepth(progress: number, knots: readonly DepthKnot[]): number {
  const length = knots[knots.length - 1].y
  return interpolate(knots, clamp(progress, 0, 1) * length, 'y', 'depthM')
}

/** Inverse of scrollToDepth, for menus and search. */
export function depthToScroll(depthM: number, knots: readonly DepthKnot[]): number {
  const length = knots[knots.length - 1].y
  const depth = clamp(depthM, 0, DISPLAY_MAX_DEPTH_M)
  return interpolate(knots, depth, 'depthM', 'y') / length
}

export function depthToZone(depthM: number): Zone {
  return ZONES.find((zone) => depthM < zone.depthMax) ?? ZONES[ZONES.length - 1]
}
