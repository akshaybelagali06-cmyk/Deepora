import { clamp } from './depth'

const SEAWATER_DENSITY = 1_025
const GRAVITY = 9.81
const PASCALS_PER_ATMOSPHERE = 101_325

/** Hydrostatic pressure in atmospheres, including the air above the sea. */
export function pressureAtm(depthM: number): number {
  return 1 + (SEAWATER_DENSITY * GRAVITY * depthM) / PASCALS_PER_ATMOSPHERE
}

// Representative tropical profile. Real water varies with place and season, so the
// interface always labels this value as approximate.
const TEMPERATURE_PROFILE: readonly (readonly [number, number])[] = [
  [0, 26],
  [100, 22],
  [200, 16],
  [500, 8],
  [1_000, 4.5],
  [2_000, 2.5],
  [4_000, 1.6],
  [6_000, 1.7],
  [10_935, 2.5],
]

export function approximateTemperatureC(depthM: number): number {
  const last = TEMPERATURE_PROFILE[TEMPERATURE_PROFILE.length - 1]

  for (let index = 1; index < TEMPERATURE_PROFILE.length; index += 1) {
    const [depthB, temperatureB] = TEMPERATURE_PROFILE[index]
    if (depthM > depthB) continue
    const [depthA, temperatureA] = TEMPERATURE_PROFILE[index - 1]
    const t = clamp((depthM - depthA) / (depthB - depthA), 0, 1)
    return temperatureA + (temperatureB - temperatureA) * t
  }

  return last[1]
}

/** Art-directed daylight: 1 at the surface, 0 from 1,000 m down. */
export function daylightAt(depthM: number): number {
  const fade = 1 - clamp(depthM / 1_000, 0, 1)
  return Math.exp(-depthM / 230) * fade
}

/** Art-directed brightness of open water. Reaches black in the hadal zone. */
export function waterGlowAt(depthM: number): number {
  const sunlit = Math.exp(-depthM / 420)
  const deep = 0.16 * (1 - clamp(depthM / 6_500, 0, 1))
  return clamp(sunlit * 0.84 + deep, 0, 1)
}

/** The submarine lamp switches on through the lower twilight zone. */
export function lampAt(depthM: number): number {
  const t = clamp((depthM - 350) / 550, 0, 1)
  return t * t * (3 - 2 * t)
}
