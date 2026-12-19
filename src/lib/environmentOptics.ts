import { Color } from 'three'

export const DISPLAY_MAX_DEPTH_M = 10_935
export const SURFACE_OPTICAL_CUTOFF_M = 180

export interface DepthStopColors {
  readonly surface: Color
  readonly depth200: Color
  readonly depth1000: Color
  readonly depth4000: Color
  readonly depth6000: Color
  readonly depth10935: Color
  readonly textMuted: Color
}

export interface DepthOpticsState {
  depthMeters: number
  sunStrength: number
  shaftStrength: number
  snowAmbientFloor: number
  extinctionScale: number
  turbidityStrength: number
  waterTopColor: Color
  waterHorizonColor: Color
  waterDeepColor: Color
  snowDeepTint: Color
}

interface StopPair {
  readonly depth: number
  readonly keyA: keyof DepthStopColors
  readonly keyB: keyof DepthStopColors
  readonly mix: number
}

const TOP_STOPS: readonly StopPair[] = [
  { depth: 0, keyA: 'depth1000', keyB: 'depth200', mix: 0.34 },
  { depth: 200, keyA: 'depth1000', keyB: 'depth4000', mix: 0.15 },
  { depth: 1_000, keyA: 'depth4000', keyB: 'depth6000', mix: 0.2 },
  { depth: 4_000, keyA: 'depth6000', keyB: 'depth10935', mix: 0.35 },
  { depth: 6_000, keyA: 'depth6000', keyB: 'depth10935', mix: 0.65 },
  { depth: DISPLAY_MAX_DEPTH_M, keyA: 'depth10935', keyB: 'depth10935', mix: 0 },
]

const HORIZON_STOPS: readonly StopPair[] = [
  { depth: 0, keyA: 'depth4000', keyB: 'depth1000', mix: 0.28 },
  { depth: 200, keyA: 'depth4000', keyB: 'depth6000', mix: 0.35 },
  { depth: 1_000, keyA: 'depth6000', keyB: 'depth4000', mix: 0.15 },
  { depth: 4_000, keyA: 'depth6000', keyB: 'depth10935', mix: 0.55 },
  { depth: DISPLAY_MAX_DEPTH_M, keyA: 'depth10935', keyB: 'depth10935', mix: 0 },
]

const DEEP_STOPS: readonly StopPair[] = [
  { depth: 0, keyA: 'depth6000', keyB: 'depth10935', mix: 0.42 },
  { depth: 200, keyA: 'depth6000', keyB: 'depth10935', mix: 0.65 },
  { depth: 1_500, keyA: 'depth6000', keyB: 'depth10935', mix: 0.85 },
  { depth: 4_500, keyA: 'depth10935', keyB: 'depth10935', mix: 0 },
  { depth: DISPLAY_MAX_DEPTH_M, keyA: 'depth10935', keyB: 'depth10935', mix: 0 },
]

const SCRATCH_NEXT = new Color()

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min
  }
  return Math.min(max, Math.max(min, value))
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

export function clampDepthMeters(depthMeters: number): number {
  return clamp(depthMeters, 0, DISPLAY_MAX_DEPTH_M)
}

/**
 * Computes normalized sunlight penetration (1 at 0 m, faint twilight near 200-900 m,
 * 0 below 1,000 m) for depth-parameterized underwater shaders.
 */
export function computeSunStrength(depthMeters: number): number {
  const depth = clampDepthMeters(depthMeters)
  if (depth >= 1_000) {
    return 0
  }
  const euphotic = Math.exp(-depth / 75)
  const twilightFade = 1 - smoothstep(650, 1_000, depth)
  return clamp(euphotic * twilightFade, 0, 1)
}

/**
 * Computes volumetric light-shaft strength (1 at 0 m, smoothly extinguished by 180 m).
 */
export function computeShaftStrength(depthMeters: number): number {
  const depth = clampDepthMeters(depthMeters)
  if (depth >= SURFACE_OPTICAL_CUTOFF_M) {
    return 0
  }
  const attenuation = Math.exp(-depth / 55)
  const cutoff = 1 - smoothstep(110, SURFACE_OPTICAL_CUTOFF_M, depth)
  return clamp(attenuation * cutoff, 0, 1)
}

/**
 * Keeps deep-water marine snow subtly visible via ambient particulate scatter
 * instead of fading to zero below 100 m.
 */
export function computeSnowAmbientFloor(depthMeters: number): number {
  const depth = clampDepthMeters(depthMeters)
  const deepTransition = smoothstep(80, 1_200, depth)
  const hadalFade = 1 - 0.3 * smoothstep(5_000, DISPLAY_MAX_DEPTH_M, depth)
  return clamp(0.14 + 0.14 * deepTransition * hadalFade, 0, 1)
}

/**
 * Increases water extinction slightly in deeper zones to tighten abyssal/hadal visibility.
 */
export function computeExtinctionScale(depthMeters: number): number {
  const depth = clampDepthMeters(depthMeters)
  return 1 + 0.85 * smoothstep(200, 4_000, depth)
}

function sampleStopColor(
  stop: StopPair,
  palette: DepthStopColors,
  target: Color,
): Color {
  return target.copy(palette[stop.keyA]).lerp(palette[stop.keyB], stop.mix)
}

function interpolateStopPairs(
  stops: readonly StopPair[],
  depthMeters: number,
  palette: DepthStopColors,
  target: Color,
): Color {
  const depth = clampDepthMeters(depthMeters)

  for (let index = 0; index < stops.length - 1; index += 1) {
    const current = stops[index]
    const next = stops[index + 1]
    if (depth <= next.depth) {
      const span = Math.max(next.depth - current.depth, 1)
      const factor = clamp((depth - current.depth) / span, 0, 1)
      sampleStopColor(current, palette, target)
      sampleStopColor(next, palette, SCRATCH_NEXT)
      return target.lerp(SCRATCH_NEXT, factor)
    }
  }

  return sampleStopColor(stops[stops.length - 1], palette, target)
}

/**
 * Scales subtle volumetric turbidity wisps so upper sunlit water shows rich
 * suspended haze while deep abyssal/hadal water settles into calm darkness.
 */
export function computeTurbidityStrength(depthMeters: number): number {
  const depth = clampDepthMeters(depthMeters)
  return clamp(1 - 0.72 * smoothstep(200, 4_000, depth), 0.25, 1)
}

export function createDepthOpticsState(palette: DepthStopColors): DepthOpticsState {
  const state: DepthOpticsState = {
    depthMeters: 0,
    sunStrength: 1,
    shaftStrength: 1,
    snowAmbientFloor: 0.14,
    extinctionScale: 1,
    turbidityStrength: 1,
    waterTopColor: palette.depth200.clone(),
    waterHorizonColor: palette.depth1000.clone(),
    waterDeepColor: palette.depth6000.clone(),
    snowDeepTint: palette.textMuted.clone(),
  }

  return updateDepthOpticsState(state, 0, palette)
}

/**
 * Mutates an existing DepthOpticsState in place with zero allocations.
 */
export function updateDepthOpticsState(
  state: DepthOpticsState,
  depthMeters: number,
  palette: DepthStopColors,
): DepthOpticsState {
  const depth = clampDepthMeters(depthMeters)
  state.depthMeters = depth
  state.sunStrength = computeSunStrength(depth)
  state.shaftStrength = computeShaftStrength(depth)
  state.snowAmbientFloor = computeSnowAmbientFloor(depth)
  state.extinctionScale = computeExtinctionScale(depth)
  state.turbidityStrength = computeTurbidityStrength(depth)

  interpolateStopPairs(TOP_STOPS, depth, palette, state.waterTopColor)
  interpolateStopPairs(HORIZON_STOPS, depth, palette, state.waterHorizonColor)
  interpolateStopPairs(DEEP_STOPS, depth, palette, state.waterDeepColor)

  state.snowDeepTint
    .copy(palette.textMuted)
    .lerp(palette.depth200, 0.25 * state.sunStrength)

  return state
}
