import type { Zone } from '../types/zone'

/** Challenger Deep, the deepest point of the descent. */
export const DISPLAY_MAX_DEPTH_M = 10_935

/** Deepest fish filmed: Pseudoliparis, Izu-Ogasawara Trench, 2022 (NHM, UWA). */
export const DEEPEST_FISH_OBSERVED_M = 8_336

export const ZONES: readonly Zone[] = [
  {
    id: 'sunlight',
    name: 'Sunlight zone',
    depthMin: 0,
    depthMax: 200,
    summary: 'Enough light for plants and algae to grow.',
  },
  {
    id: 'twilight',
    name: 'Twilight zone',
    depthMin: 200,
    depthMax: 1_000,
    summary: 'A dim blue glow from above, fading with every metre.',
  },
  {
    id: 'midnight',
    name: 'Midnight zone',
    depthMin: 1_000,
    depthMax: 4_000,
    summary: 'No sunlight at all. Animals make their own.',
  },
  {
    id: 'abyssal',
    name: 'Abyssal zone',
    depthMin: 4_000,
    depthMax: 6_000,
    summary: 'Cold, still water over wide plains of mud.',
  },
  {
    id: 'hadal',
    name: 'Hadal zone',
    depthMin: 6_000,
    depthMax: DISPLAY_MAX_DEPTH_M,
    summary: 'Only the deep trenches reach this far down.',
  },
]
