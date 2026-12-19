export type ZoneId =
  'epipelagic' | 'mesopelagic' | 'bathypelagic' | 'abyssopelagic' | 'hadalpelagic'

export type ZoneColorToken =
  | '--color-zone-epipelagic'
  | '--color-zone-mesopelagic'
  | '--color-zone-bathypelagic'
  | '--color-zone-abyssopelagic'
  | '--color-zone-hadalpelagic'

export interface Zone {
  id: ZoneId
  name: string
  depthMin: number
  depthMax: number
  colorToken: ZoneColorToken
}
