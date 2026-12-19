export interface CreatureSource {
  title: string
  organization: string
  url: string
}

export interface Creature {
  id: string
  commonName: string
  scientificName: string
  depthMin: number | null
  depthMax: number | null
  sizeMeters: number | null
  sources: readonly CreatureSource[]
  verified: boolean
}
