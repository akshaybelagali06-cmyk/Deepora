/** A human story at its real depth: a dive, a wreck or a record. */
export interface Milestone {
  id: string
  name: string
  depthM: number
  text: string
  sourceName: string
  sourceUrl: string
  /** Height it needs on screen, in world units. */
  height: number
}
