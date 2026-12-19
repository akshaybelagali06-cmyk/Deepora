// Central timing and easing vocabulary for DEEPORA (no bounce or elastic curves).
export const DURATIONS_MS = {
  micro: 160,
  panel: 380,
  zone: 950,
  reduced: 0,
} as const

export const GSAP_EASES = {
  settle: 'power3.out',
  exit: 'power2.inOut',
  zone: 'power2.inOut',
  linear: 'none',
} as const

export const CSS_EASINGS = {
  settle: 'cubic-bezier(0.22, 1, 0.36, 1)',
  exit: 'cubic-bezier(0.4, 0, 0.2, 1)',
  linear: 'linear',
} as const
