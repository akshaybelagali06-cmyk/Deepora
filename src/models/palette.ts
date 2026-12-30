import type { Vec3 } from './kit'

/**
 * Animal colours in linear light, judged by eye from photographs taken under a
 * submarine lamp. Interface colours live in src/styles/tokens.css.
 */
export const INK = {
  pale: [0.62, 0.5, 0.42],
  lens: [0.34, 0.4, 0.46],
  vampire: [0.135, 0.024, 0.017],
  vampireDark: [0.034, 0.006, 0.007],
  vampireInner: [0.022, 0.005, 0.008],
  vampireEye: [0.05, 0.17, 0.34],
  filament: [0.6, 0.34, 0.26],
} as const satisfies Record<string, Vec3>

/** Most deep-sea light is blue, because blue travels furthest through water. */
export const BLUE_LIGHT: Vec3 = [0.12, 0.55, 1.0]
