import type { Vec3 } from './kit'

/** How an animal moves when nothing disturbs it. */
export type Habit =
  /** Swims back and forth, banks into turns and pauses. */
  | 'cruise'
  /** Hangs in the water with small corrections. */
  | 'hover'
  /** Pumps a bell, then glides. */
  | 'pulse'
  /** Creeps over the seabed. */
  | 'crawl'
  /** Grows from the seabed or a rock. */
  | 'fixed'

/** What it does when the pointer or the lamp comes near. */
export type Notice = 'curious' | 'flee' | 'freeze' | 'flash' | 'charge' | 'withdraw'

/** One controllable movement. Specials are short lists of these with times. */
export type Act =
  | 'pose'
  | 'flash'
  | 'burst'
  | 'dart'
  | 'charge'
  | 'rise'
  | 'part1'
  | 'part2'
  | 'drop1'
  | 'pump'
  | 'flap'
  | 'spin'
  | 'nod'

export interface Beat {
  act: Act
  /** Seconds after the special starts. */
  from: number
  to: number
  /** 1 is the full movement. */
  amount?: number
}

export interface Motion {
  /** Swimming wave: size, waves per body and beats per second. */
  swim?: readonly [number, number, number]
  /** Whales, seals and dolphins beat up and down. */
  vertical?: boolean
  /** Fins and wings: size, beats per second and share that sweeps back. */
  flap?: readonly [number, number, number]
  /** Loose parts: size, speed and ripple. */
  sway?: readonly [number, number, number]
  /** Bell or mantle: squeeze, stretch and beats per second. */
  pulse?: readonly [number, number, number]
  pulseAlongX?: boolean
  /** Travel speed in body lengths per second. */
  speed?: number
}

export interface Glow {
  /** Colour of a flash. Defaults to the usual blue of the deep sea. */
  color?: Vec3
  /** Light it always gives off. */
  base?: number
  /** Waves of light along the body, and how sharp they are. */
  waves?: number
  width?: number
  /** Flashes per second. */
  speed?: number
}

export interface School {
  count: number
  /** Half size of the group, in body lengths. */
  spread: Vec3
}

export interface ModelSpec {
  /** A licensed file in public/models. Without one the shape is made in code. */
  file?: string
  /** Colours a file that has no texture, and marks its moving parts. */
  dress?: string
  /** Use the file's normal and roughness maps as well as its colour map. */
  skinMaps?: boolean
  /** Multiplies the texture colours. */
  tint?: Vec3
  /** Length on screen in world units, when the usual scale does not suit it. */
  length?: number
  /** Height divided by length, for spacing. */
  tall: number
  /** Texture detail size, relief, scratches and roughness. */
  skin?: readonly [number, number, number, number]
  motion: Motion
  habit: Habit
  notice: Notice
  special: readonly Beat[]
  glow?: Glow
  school?: School
  /** See-through bodies need blending. Solid ones are faster without it. */
  clear?: boolean
  /** Distance from the plane the animals swim in, towards the camera. */
  z?: number
  /** Turning point of each detachable or rotating part. */
  pivots?: readonly Vec3[]
  /** Rotation of part 1 and 2 at full movement, in radians. */
  turns?: readonly Vec3[]
  /** Where light or fluid leaves the body in a burst. */
  source?: Vec3
  /** Body points visitors can open. The text for each one lives in the data file. */
  points: Readonly<Record<string, Vec3>>
  /** Where the same points sit while the body holds its second pose. */
  posedPoints?: Readonly<Record<string, Vec3>>
}
