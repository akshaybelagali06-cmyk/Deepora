/** A human story at its real depth: a dive, a wreck or a record. */
export interface Milestone {
  id: string
  name: string
  depthM: number
  text: string
  sourceName: string
  sourceUrl: string
  /** What the scene shows beside the text. */
  scene: 'diver' | 'wreck' | 'line'
  length: number
  height: number
}
