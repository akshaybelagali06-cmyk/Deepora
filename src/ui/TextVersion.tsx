import { CREATURES } from '../data/creatures'
import { MILESTONES } from '../data/milestones'
import { ZONES } from '../data/zones'
import { depthText, metres, sizeText } from '../lib/format'

/** The whole dive as a readable page, for browsers without 3D and for screen readers. */
export function TextVersion({ reason }: { reason?: string }) {
  return (
    <div className="text-version">
      <header>
        <h1>Deepora</h1>
        <p>
          The ocean from the surface to {metres(10_935)}, and who lives at each depth.
        </p>
        {reason ? <p role="status">{reason}</p> : null}
      </header>
      {ZONES.map((zone) => (
        <section aria-labelledby={`text-${zone.id}`} key={zone.id}>
          <h2 id={`text-${zone.id}`}>{zone.name}</h2>
          <p>
            {metres(zone.depthMin)} to {metres(zone.depthMax)}. {zone.summary}
          </p>
          <ul>
            {CREATURES.filter(
              ({ depthM }) => depthM >= zone.depthMin && depthM < zone.depthMax,
            ).map((creature) => (
              <li key={creature.id}>
                <img
                  alt=""
                  height={90}
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.hidden = true
                  }}
                  src={`/thumbs/${creature.id}.webp`}
                  width={180}
                />
                <div>
                  <h3>{creature.name}</h3>
                  <p>
                    <i>{creature.scientificName}</i>.{' '}
                    {depthText(creature.depthMinM, creature.depthMaxM, creature.depthM)}
                    {creature.sizeM === null
                      ? '.'
                      : `, up to ${sizeText(creature.sizeM)}${creature.sizeOf ? ` ${creature.sizeOf}` : ''}.`}
                  </p>
                  <p>{creature.fact}</p>
                  {creature.food ? <p>Food: {creature.food}</p> : null}
                  {creature.survival ? <p>{creature.survival}</p> : null}
                  <a href={creature.sourceUrl}>Source: {creature.sourceName}</a>
                </div>
              </li>
            ))}
          </ul>
          {MILESTONES.filter(
            ({ depthM }) => depthM >= zone.depthMin && depthM < zone.depthMax,
          ).map((milestone) => (
            <p key={milestone.id}>
              {milestone.name}, {metres(milestone.depthM)}. {milestone.text}{' '}
              <a href={milestone.sourceUrl}>Source: {milestone.sourceName}</a>
            </p>
          ))}
        </section>
      ))}
    </div>
  )
}
