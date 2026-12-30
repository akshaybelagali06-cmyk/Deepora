import { useEffect, useRef } from 'react'
import { pointMarkers, presences } from '../experience/stops'
import { findStop } from '../lib/descent'
import { depthText, sizeText } from '../lib/format'
import { useExploration } from '../stores/exploration'
import type { Creature } from '../types/creature'
import { OrbitArea } from './OrbitArea'
import { SizeComparison } from './SizeComparison'
import { Voice } from './Voice'

const DEPTH_LABEL: Record<Creature['depthType'], string> = {
  record: 'Deepest record',
  observed: 'Depth, as observed',
  'typical range': 'Usual depth',
}

export function CreaturePanel() {
  const focusId = useExploration((state) => state.focusId)
  const stop = focusId ? findStop(focusId) : undefined
  return stop?.kind === 'creature' ? (
    <Details creature={stop.creature} key={stop.id} />
  ) : null
}

function Details({ creature }: { creature: Creature }) {
  const { leave, openPoint } = useExploration.getState()
  const pointKey = useExploration((state) => state.pointKey)
  const point = creature.points.find(({ key }) => key === pointKey)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    presences.get(creature.id)?.perform()
    return () => {
      const button = document.getElementById(`meet-${creature.id}`)
      if (!button) return
      // It is hidden until the next frame, and a hidden button cannot take focus.
      button.hidden = false
      button.focus({ preventScroll: true })
    }
  }, [creature.id])

  return (
    <>
      <OrbitArea name={creature.name} />
      <div className="points">
        {creature.points.map(({ key, label, fact }) => (
          <button
            aria-label={`${label}. Show what it does.`}
            aria-pressed={key === pointKey}
            className="point"
            hidden
            key={key}
            onClick={() => {
              openPoint(key === pointKey ? null : key)
              presences.get(creature.id)?.play(key)
            }}
            ref={(element) => {
              if (element) pointMarkers.set(key, element)
              else pointMarkers.delete(key)
            }}
            title={fact ? label : undefined}
            type="button"
          />
        ))}
      </div>
      <p aria-live="polite" className="caption">
        {point ? (
          <span>
            <strong>{point.label}.</strong> {point.fact}
          </span>
        ) : null}
      </p>
      <section aria-labelledby="creature-name" className="creature-panel">
        <h2 id="creature-name" ref={heading} tabIndex={-1}>
          {creature.name}
        </h2>
        <p className="creature-panel__latin">{creature.scientificName}</p>
        <p>{creature.fact}</p>
        <dl>
          <div>
            <dt>{DEPTH_LABEL[creature.depthType]}</dt>
            <dd>
              {depthText(creature.depthMinM, creature.depthMaxM, creature.depthM)}
            </dd>
          </div>
          <div>
            <dt>Largest size</dt>
            <dd>
              {creature.sizeM === null
                ? 'Not given by our sources'
                : `${sizeText(creature.sizeM)}${creature.sizeOf ? ` ${creature.sizeOf}` : ''}`}
            </dd>
          </div>
          {creature.food ? (
            <div>
              <dt>Food</dt>
              <dd>{creature.food}</dd>
            </div>
          ) : null}
          {creature.survival ? (
            <div>
              <dt>How it survives</dt>
              <dd>{creature.survival}</dd>
            </div>
          ) : null}
          <div>
            <dt>What you see</dt>
            <dd>{creature.behaviour}</dd>
          </div>
        </dl>
        <SizeComparison creature={creature} />
        <Voice id={creature.id} name={creature.name} />
        <p className="creature-panel__source">
          <a href={creature.sourceUrl} rel="noreferrer" target="_blank">
            Source: {creature.sourceName}
          </a>
          {creature.behaviourSource &&
          creature.behaviourSource !== creature.sourceUrl ? (
            <a href={creature.behaviourSource} rel="noreferrer" target="_blank">
              Source for the behaviour
            </a>
          ) : null}
        </p>
        <div className="creature-panel__actions">
          <button onClick={() => presences.get(creature.id)?.perform()} type="button">
            Watch it again
          </button>
          <button onClick={leave} type="button">
            Back to the dive
          </button>
        </div>
      </section>
    </>
  )
}
