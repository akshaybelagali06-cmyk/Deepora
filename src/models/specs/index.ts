import type { ModelSpec } from '../types'
import { FILE_MODELS } from './files'
import { BOTTOM_MODELS } from './bottom'
import { FISH_MODELS } from './fish'
import { SOFT_MODELS } from './soft'

export const MODELS: Readonly<Record<string, ModelSpec>> = {
  ...FILE_MODELS,
  ...FISH_MODELS,
  ...SOFT_MODELS,
  ...BOTTOM_MODELS,
  'vampire-squid': {
    tall: 0.75,
    length: 1.9,
    skin: [1.7, 0.007, 0.1, 0.62],
    motion: {
      flap: [0.075, 0.55, 0.35],
      sway: [0.02, 0.5, 5],
      pulse: [0.045, 0, 0.22],
      pulseAlongX: true,
      speed: 0.09,
    },
    habit: 'hover',
    notice: 'flash',
    special: [
      { act: 'pose', from: 0.2, to: 8.5 },
      { act: 'flash', from: 1.8, to: 8 },
      { act: 'burst', from: 5.4, to: 8.4 },
    ],
    glow: { waves: 1.6, width: 0.5, speed: 1.1 },
    source: [0.2, 0, 0.3],
    points: {
      cloak: [-0.3, 0.2, 0.12],
      eye: [0.075, 0.03, 0.175],
      filament: [-0.5, 0.16, 0.3],
      tips: [-0.5, -0.12, 0.2],
    },
    posedPoints: {
      cloak: [0.25, 0.17, 0.12],
      eye: [0.075, 0.03, 0.2],
      filament: [0.02, 0.1, 0.12],
      tips: [0.42, -0.1, 0.15],
    },
  },
}
