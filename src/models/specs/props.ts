import type { ModelSpec } from '../types'
import { still } from './motion'

const resting = (
  file: string | undefined,
  rest: Partial<ModelSpec> = {},
): ModelSpec => ({
  file,
  tall: 0.6,
  motion: {},
  habit: 'fixed',
  notice: 'freeze',
  special: [],
  points: {},
  ...rest,
})

/** Things that belong to a place and are not animals to meet. */
export const PROPS: Readonly<Record<string, ModelSpec>> = {
  'reef-coral': resting('/models/reef-coral.glb', { skin: [5, 0.05, 0, 0.7] }),
  'brain-coral': resting('/models/brain-coral.glb', { skin: [5, 0.05, 0, 0.7] }),
  'tube-sponge': resting('/models/tube-sponge.glb', { skin: [5, 0.05, 0, 0.7] }),
  'deep-corals': resting('/models/deep-corals.glb', {
    tint: [1.9, 1.5, 1.35],
    skin: [5, 0.05, 0, 0.7],
  }),
  'deep-sponge': resting('/models/deep-sponge.glb', {
    tint: [1.7, 1.05, 0.8],
    skin: [5, 0.05, 0, 0.7],
  }),
  'seamount-sponge': resting('/models/seamount-sponge.glb', {
    tint: [1.5, 0.72, 0.8],
    skin: [5, 0.05, 0, 0.7],
  }),
  'whale-fall': resting('/models/whale-fall.glb', {
    tint: [1.7, 1.25, 0.95],
    skin: [5, 0.06, 0, 0.7],
  }),
  diver: resting('/models/diver.glb', {
    dress: 'diver',
    skin: [9, 0.0015, 0, 0.5],
    habit: 'hover',
    motion: { swim: [0.02, 4, 0.5] },
  }),
  kelp: resting(undefined, {
    motion: still(0.035, 0.1, 3),
    skin: [40, 0.004, 0, 0.35],
  }),
  chimney: resting(undefined),
  'liner-bow': resting(undefined),
  'sailing-ship': resting(undefined),
  battleship: resting(undefined),
  'destroyer-bow': resting(undefined),
  bathysphere: resting(undefined),
  trieste: resting(undefined),
  'rock-ledge': resting(undefined),
  'mud-plain': resting(undefined),
  cliff: resting(undefined),
}
