import type { Act } from '../models/types'

export interface BodyPoint {
  /** Same key as in the model, which holds its place on the body. */
  key: string
  label: string
  /** One short fact, from the animal's sources. */
  fact: string
  /** The movement this part shows. */
  act: Act
}

/** How depthM is known: a species record, one sighting, or the range it usually lives in. */
export type DepthType = 'record' | 'observed' | 'typical range'

export interface Creature {
  id: string
  name: string
  scientificName: string
  /** Where the animal is placed in the descent. */
  depthM: number
  depthType: DepthType
  depthMinM: number | null
  depthMaxM: number | null
  /** Largest size given by a source; null when no opened source states one. */
  sizeM: number | null
  /** What sizeM measures, when it is not the whole length. */
  sizeOf?: string
  /** Given by a source as living in, or recorded from, the Indian Ocean. */
  indianOcean?: true
  fact: string
  /** What it eats and how it survives, or null when no opened source says. */
  food: string | null
  survival: string | null
  /** What visitors see it do, and where that was described. */
  behaviour: string
  /** Null when the behaviour has not been observed; the text then says so. */
  behaviourSource: string | null
  points: readonly BodyPoint[]
  sourceName: string
  sourceUrl: string
  /** Second source, when the size or the fact is not on the first page. */
  extraSourceUrl?: string
  model: string
  modelLicence: string
}
