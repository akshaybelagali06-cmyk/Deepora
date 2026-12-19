// Art-directed optical approximation for the Stage 1b/1c surface scene. These values
// shape visibility and colour falloff; they are not presented as measured site data.
export const SUN_DIRECTION: readonly [number, number, number] = [-0.14, 0.72, -0.68]
export const SURFACE_HEIGHT = 4.2
export const SURFACE_CENTER_X = 0
export const SURFACE_CENTER_Z = -12
export const SURFACE_SIZE = 320
export const SURFACE_SEGMENTS = 96
// The grid is remapped radially so detail stays over the camera while the
// plane reaches past the range where water extinction hides its far edge.
export const SURFACE_EXTENT = 420
export const SURFACE_EDGE_EXPANSION = 1.9
export const EXTINCTION_RGB: readonly [number, number, number] = [0.072, 0.026, 0.019]
export const MAX_VOLUMETRIC_DISTANCE = 48
export const SNOW_ATLAS_GRID = 4
