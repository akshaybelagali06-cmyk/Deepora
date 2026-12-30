import { CREATURES } from '../data/creatures'
import { MILESTONES } from '../data/milestones'
import { MODELS } from '../models/specs'
import type { Creature } from '../types/creature'
import type { Milestone } from '../types/milestone'
import { createLayout, displaySize } from './layout'

export type Stop =
  | { kind: 'creature'; id: string; depthM: number; length: number; creature: Creature }
  | {
      kind: 'milestone'
      id: string
      depthM: number
      length: number
      milestone: Milestone
    }

const creatureStops = CREATURES.filter(({ model }) => model in MODELS).map(
  (creature): Stop => {
    const spec = MODELS[creature.model]
    return {
      kind: 'creature',
      id: creature.id,
      depthM: creature.depthM,
      length: spec.length ?? displaySize(creature.sizeM),
      creature,
    }
  },
)

const milestoneStops = MILESTONES.map((milestone): Stop => ({
  kind: 'milestone',
  id: milestone.id,
  depthM: milestone.depthM,
  length: milestone.length,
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
