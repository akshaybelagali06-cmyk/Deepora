import type { Beat, Motion } from '../types'

/** Tail beats per second fall with body size, as they do in real swimmers. */
export const swim = (
  size: number,
  waves: number,
  beats: number,
  speed: number,
): Motion => ({
  swim: [size, waves, beats],
  flap: [0.03, beats * 0.4, 0.3],
  speed,
})

export const whale = (size: number, beats: number, speed: number): Motion => ({
  swim: [size, 3.6, beats],
  vertical: true,
  flap: [0.025, beats * 0.5, 0.4],
  speed,
})

/** Short bursts that show what a fast swimmer can do. */
export const DART: readonly Beat[] = [
  { act: 'dart', from: 0.2, to: 2.4 },
  { act: 'nod', from: 1.6, to: 4, amount: 0.4 },
]

export const still = (sway: number, speed = 0.35, ripple = 3): Motion => ({
  sway: [sway, speed, ripple],
})
