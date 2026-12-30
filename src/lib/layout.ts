import { DISPLAY_MAX_DEPTH_M } from '../data/zones'
import type { DepthKnot } from './depth'

export interface LayoutItem {
  id: string
  depthM: number
  /** Height on screen in world units. */
  height: number
}

export interface Layout {
  knots: readonly DepthKnot[]
  /** Distance below the surface of every item, by id. */
  y: ReadonlyMap<string, number>
  length: number
}

const FIRST_GAP = 4.6
const LAST_GAP = 4.2
const GAP = 2.5
const QUIET_EVERY = 7
const QUIET_GAP = 3.4

/**
 * Spaces animals evenly along the descent and lets the depth counter follow them, so
 * each one is met at its true depth without crowds or long empty stretches.
 */
export function createLayout(items: readonly LayoutItem[]): Layout {
  const sorted = [...items].sort((a, b) => a.depthM - b.depthM)
  const knots: DepthKnot[] = [{ y: 0, depthM: 0 }]
  const y = new Map<string, number>()
  let cursor = 0

  sorted.forEach((item, index) => {
    const before = index === 0 ? 0 : sorted[index - 1].height / 2 + GAP
    // A longer dark stretch now and then builds suspense.
    const quiet = index > 0 && index % QUIET_EVERY === 0 ? QUIET_GAP : 0
    cursor += index === 0 ? FIRST_GAP : before + item.height / 2 + quiet
    y.set(item.id, cursor)
    knots.push({ y: cursor, depthM: item.depthM })
  })

  const last = sorted.length > 0 ? sorted[sorted.length - 1].height / 2 : 0
  const length = cursor + last + LAST_GAP
  knots.push({ y: length, depthM: DISPLAY_MAX_DEPTH_M })
  return { knots, y, length }
}

/** On-screen length for a real size: small animals stay visible, whales still tower. */
export function displaySize(sizeM: number | null): number {
  return 0.95 * ((sizeM ?? 0.12) / 0.1) ** 0.31
}
