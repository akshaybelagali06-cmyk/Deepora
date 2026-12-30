type Vec3 = readonly [number, number, number]

export type GroundShape = 'rock-ledge' | 'mud-plain' | 'cliff'
/** What rock and loose sediment look like. Colours live in src/models/palette.ts. */
export type GroundLook =
  | 'reef'
  | 'sand'
  | 'slope'
  | 'mud'
  | 'basalt'
  | 'plain'
  | 'trench'
  | 'rust'
  | 'wood'
  | 'steel'
  | 'paint'
  | 'mineral'

export interface Prop {
  /** A shape or file in src/models/specs/props.ts, or an animal from the same folder. */
  model: string
  /** From the point under the animal's feet: right, up and towards the camera. */
  at: Vec3
  length: number
  /** Turn around the upright axis, and tilt for things that lie at an angle. */
  turn?: number
  tilt?: number
  /** Rock, rust, wood and steel use the seabed shader; living things do not. */
  look?: GroundLook
  /** Schools scatter in front of it. */
  hunter?: boolean
}

/** The real place around a stop. Positions are world units on screen. */
export interface Place {
  ground?: {
    shape: GroundShape
    look: GroundLook
    /** Mirrors the shape, so neighbours do not look alike. */
    flip?: boolean
    /** Extra distance below the animal, for those that swim above the ground. */
    drop?: number
  }
  props?: readonly Prop[]
  plumes?: readonly { kind: 'smoke' | 'bubbles'; at: Vec3; size: number }[]
}
