import { CREATURES } from '../data/creatures'
import { MILESTONES } from '../data/milestones'
import { PLACES } from '../data/places'
import { MODELS } from '../models/specs'
import type { Creature } from '../types/creature'
import type { Milestone } from '../types/milestone'
import { createLayout, displaySize } from './layout'

interface Base {
  id: string
  depthM: number
  /** How far above and below its middle it can still be seen. */
  reach: number
}

/** Rocks and wrecks stand further back, so they come into view earlier. */
const PLACE_REACH = 4

export type Stop =
  | (Base & { kind: 'creature'; length: number; creature: Creature })
  | (Base & { kind: 'milestone'; milestone: Milestone })

const creatureStops = CREATURES.map((creature): Stop => {
  const length = MODELS[creature.model].length ?? displaySize(creature.sizeM)
  return {
    kind: 'creature',
    id: creature.id,
    depthM: creature.depthM,
    length,
    reach: length / 2 + (creature.id in PLACES ? PLACE_REACH : 0),
    creature,
  }
})

const milestoneStops = MILESTONES.map((milestone): Stop => ({
  kind: 'milestone',
  id: milestone.id,
  depthM: milestone.depthM,
  reach: milestone.height / 2 + PLACE_REACH,
  milestone,
}))

/** Everything met on the way down, from the surface to the bottom. */
export const STOPS: readonly Stop[] = [...creatureStops, ...milestoneStops].sort(
  (a, b) => a.depthM - b.depthM,
)

export const LAYOUT = createLayout(
  STOPS.map((stop) => ({
    id: stop.id,
    depthM: stop.depthM,
    height:
      stop.kind === 'creature'
        ? stop.length * MODELS[stop.creature.model].tall
        : stop.milestone.height,
  })),
)

const byId = new Map(STOPS.map((stop) => [stop.id, stop]))

export function findStop(id: string): Stop | undefined {
  return byId.get(id)
}

export function progressOf(id: string): number {
  return (LAYOUT.y.get(id) ?? 0) / LAYOUT.length
}
