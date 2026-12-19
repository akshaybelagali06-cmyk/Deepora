import type { Zone } from '../types/zone'

// Approximate Challenger Deep reference cap and NOAA deepest-fish boundary.
export const DISPLAY_MAX_DEPTH_M = 10_935
export const DEEPEST_FISH_OBSERVED_M = 8_336

export const ZONES: readonly Zone[] = [
  {
    id: 'epipelagic',
    name: 'Epipelagic',
    commonName: 'Sunlight zone',
    depthMin: 0,
    depthMax: 200,
    scrollWeight: 18,
    colorToken: '--color-zone-epipelagic',
    summary:
      'Sunlit upper waters where photosynthesis and refracted surface light shape visibility.',
  },
  {
    id: 'mesopelagic',
    name: 'Mesopelagic',
    commonName: 'Twilight zone',
    depthMin: 200,
    depthMax: 1_000,
    scrollWeight: 20,
    colorToken: '--color-zone-mesopelagic',
    summary:
      'Dim blue waters where solar light fades and daily vertical migrations occur.',
  },
  {
    id: 'bathypelagic',
    name: 'Bathypelagic',
    commonName: 'Midnight zone',
    depthMin: 1_000,
    depthMax: 4_000,
    scrollWeight: 26,
    colorToken: '--color-zone-bathypelagic',
    summary:
      'Perpetually dark open ocean beneath the reach of sunlight, cold and high pressure.',
  },
  {
    id: 'abyssopelagic',
    name: 'Abyssopelagic',
    commonName: 'Abyssal zone',
    depthMin: 4_000,
    depthMax: 6_000,
    scrollWeight: 14,
    colorToken: '--color-zone-abyssopelagic',
    summary:
      'Near-freezing abyssal plains and deep water column with sparse falling detritus.',
  },
  {
    id: 'hadalpelagic',
    name: 'Hadalpelagic',
    commonName: 'Hadal zone',
    depthMin: 6_000,
    depthMax: DISPLAY_MAX_DEPTH_M,
    scrollWeight: 22,
    colorToken: '--color-zone-hadalpelagic',
    summary:
      'Deep ocean trenches descending toward Challenger Deep under extreme hydrostatic pressure.',
  },
] as const
