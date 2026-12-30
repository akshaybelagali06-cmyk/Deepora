/** The only eases in the project. */
export const EASE = {
  /** Camera travel and panels: leaves gently, settles without overshoot. */
  settle: 'power2.inOut',
} as const

export const DURATION = {
  /** Zone jumps, in seconds. */
  jump: 1.4,
} as const
