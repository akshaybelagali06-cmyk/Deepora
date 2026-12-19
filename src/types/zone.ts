export type ZoneId =
  | 'epipelagic'
  | 'mesopelagic'
  | 'bathypelagic'
  | 'abyssopelagic'
  | 'hadalpelagic'

export type ZoneColorToken =
  | '--color-zone-epipelagic'
  | '--color-zone-mesopelagic'
  | '--color-zone-bathypelagic'
  | '--color-zone-abyssopelagic'
  | '--color-zone-hadalpelagic'

export interface Zone {
  id: ZoneId
  name: string
  commonName: string
  depthMin: number
  depthMax: number
  scrollWeight: number
  colorToken: ZoneColorToken
  summary: string
}
