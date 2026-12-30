export type ZoneId = 'sunlight' | 'twilight' | 'midnight' | 'abyssal' | 'hadal'

export interface Zone {
  id: ZoneId
  name: string
  depthMin: number
  depthMax: number
  summary: string
}
