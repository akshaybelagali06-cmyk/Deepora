import type { Vector3 } from 'three'

/** What the camera and the page need to know about an animal on screen. */
export interface Presence {
  id: string
  /** Centre in world space, kept up to date by its owner. */
  position: Vector3
  length: number
  height: number
  /** Stands on the ground, so the camera must stay above it. */
  seated: boolean
  /** Body points in world space, by key. */
  points: Readonly<Record<string, Vector3>>
  perform: () => void
  play: (key: string) => void
}

export const presences = new Map<string, Presence>()

/** Page elements that follow something in the scene. */
export const markers = new Map<string, HTMLElement>()
export const pointMarkers = new Map<string, HTMLElement>()

/** Live numbers of the display, written every frame without React. */
export const readouts: Record<
  'depth' | 'pressure' | 'temperature' | 'marker',
  HTMLElement | null
> = { depth: null, pressure: null, temperature: null, marker: null }
