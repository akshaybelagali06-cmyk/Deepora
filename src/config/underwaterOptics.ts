// Art-directed optical approximation for the Stage 1b surface scene. These values
// shape visibility and colour falloff; they are not presented as measured site data.
export const SUN_DIRECTION: readonly [number, number, number] = [-0.13, 0.38, -0.916]
export const SURFACE_HEIGHT = 5.2
export const SURFACE_CENTER_X = 0
export const SURFACE_CENTER_Z = -40
export const SURFACE_SIZE = 320
export const SURFACE_SEGMENTS = 96
// The grid is remapped radially so detail stays near the camera while the
// plane reaches past the range where water extinction hides its far edge.
export const SURFACE_EXTENT = 640
export const SURFACE_EDGE_EXPANSION = 1.9
export const EXTINCTION_RGB: readonly [number, number, number] = [0.085, 0.034, 0.024]
export const MAX_VOLUMETRIC_DISTANCE = 34
export const SNOW_ATLAS_GRID = 4

/** Fixed upper bounds shared by shader loops and the CPU light pool. */
export const MAX_LOCAL_LIGHTS = 6
export const MAX_CAUSTIC_SAMPLES = 3
export const MAX_SHADOW_TAPS = 12
/** Screen-space refraction stores linear depth up to this range in alpha. */
export const REFRACTION_DEPTH_RANGE = 80
/** Index of refraction of seawater, used for the surface Fresnel term. */
export const WATER_IOR = 1.33
