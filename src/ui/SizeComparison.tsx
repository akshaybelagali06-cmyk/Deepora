import { sizeText } from '../lib/format'
import { MODELS } from '../models/specs'
import type { Creature } from '../types/creature'

const HUMAN_M = 1.7
// A standing diver, drawn for this project on a 34 by 100 grid.
const HUMAN_PATH =
  'M17 0a6 6 0 0 1 6 6.4c0 3.500-2 6.200-3.600 7.200l.3 2.600c4.200.6 7.600 2.400 8.300 6.400l2.800 17.200 2.200 12.600-3 .8-3.400-12.400-3.400-13.200-.6 15.400 1.400 13.400-1.600 22.800 1.600 17.400 3.800 2-.2 1.400h-9.200l-1.600-20-1-21.400-1 21.400-1.600 20H4l-.2-1.400 3.800-2 1.600-17.400-1.600-22.800L9 43l-.6-15.400L5 40.800 1.600 53.200l-3-.8L.8 39.800 3.600 22.600c.7-4 4.100-5.800 8.300-6.400l.3-2.600C10.600 12.600 8.600 9.900 8.600 6.400A6 6 0 0 1 17 0Z'

const WIDTH = 300
const HEIGHT = 124
const HUMAN_WIDTH = 34

/** Animal and person at the same scale. */
export function SizeComparison({ creature }: { creature: Creature }) {
  if (creature.sizeM === null) return null
  const tall = MODELS[creature.model].tall > 1
  const perMetre = Math.min(
    (HEIGHT - 4) / HUMAN_M,
    (tall ? HEIGHT - 4 : WIDTH - HUMAN_WIDTH - 20) / creature.sizeM,
  )
  const human = HUMAN_M * perMetre
  const animal = Math.max(creature.sizeM * perMetre, 2)

  return (
    <figure className="size">
      <svg aria-hidden="true" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <path
          d={HUMAN_PATH}
          transform={`translate(2 ${HEIGHT - human}) scale(${human / 100})`}
        />
        <image
          height={animal}
          href={`/thumbs/${creature.id}.webp`}
          preserveAspectRatio="xMinYMax meet"
          width={animal}
          x={human * 0.34 + 14}
          y={HEIGHT - animal}
        />
      </svg>
      <figcaption>
        {sizeText(creature.sizeM)}
        {creature.sizeOf ? ` ${creature.sizeOf}` : ' long'}, beside a person of 1.7 m
      </figcaption>
    </figure>
  )
}
