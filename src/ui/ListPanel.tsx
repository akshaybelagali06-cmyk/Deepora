import { useEffect, useRef, useState } from 'react'
import { CREATURES } from '../data/creatures'
import { ZONES } from '../data/zones'
import { metres } from '../lib/format'
import { useExploration } from '../stores/exploration'
import type { Creature } from '../types/creature'
import { visit } from './navigation'

function Row({ creature, met }: { creature: Creature; met: boolean }) {
  return (
    <li>
      <button className="row" onClick={() => visit(creature.id)} type="button">
        <img
          alt=""
          height={36}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.style.visibility = 'hidden'
          }}
          src={`/thumbs/${creature.id}.webp`}
          width={72}
        />
        <span className="row__name">{creature.name}</span>
        <span className="row__depth">
          {metres(creature.depthM)}
          {met ? ', met' : ''}
        </span>
      </button>
    </li>
  )
}

function usePanel() {
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    const opener = document.activeElement
    root.current?.querySelector<HTMLElement>('input, h2')?.focus()
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') useExploration.getState().setPanel(null)
    }
    window.addEventListener('keydown', close)
    return () => {
      window.removeEventListener('keydown', close)
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
    }
  }, [])
  return root
}

function CloseButton() {
  return (
    <button
      className="list-panel__close"
      onClick={() => useExploration.getState().setPanel(null)}
      type="button"
    >
      Close
    </button>
  )
}

export function SearchPanel() {
  const root = usePanel()
  const discovered = useExploration((state) => state.discovered)
  const [query, setQuery] = useState('')
  const words = query.trim().toLowerCase()
  const found = CREATURES.filter(({ name, scientificName }) =>
    `${name} ${scientificName}`.toLowerCase().includes(words),
  )

  return (
    <section aria-label="Find an animal" className="list-panel" ref={root}>
      <label htmlFor="animal-search">Find an animal by name</label>
      <input
        autoComplete="off"
        id="animal-search"
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && found.length > 0) visit(found[0].id)
        }}
        type="search"
        value={query}
      />
      <p aria-live="polite" className="list-panel__note">
        {found.length === 0
          ? 'No animal with that name. Try a shorter word, such as squid or shark.'
          : `${found.length} ${found.length === 1 ? 'animal' : 'animals'}, from the surface down`}
      </p>
      <ul>
        {found.map((creature) => (
          <Row
            creature={creature}
            key={creature.id}
            met={discovered.includes(creature.id)}
          />
        ))}
      </ul>
      <CloseButton />
    </section>
  )
}

export function Logbook() {
  const root = usePanel()
  const discovered = useExploration((state) => state.discovered)
  const clear = useExploration((state) => state.clearLogbook)

  return (
    <section aria-label="Logbook" className="list-panel" ref={root}>
      <h2 tabIndex={-1}>
        Discovered {discovered.length} of {CREATURES.length}
      </h2>
      {discovered.length === 0 ? (
        <p className="list-panel__note">
          Nothing here yet. Open an animal on the way down and it is written here.
        </p>
      ) : null}
      {ZONES.map((zone) => {
        const all = CREATURES.filter(
          ({ depthM }) => depthM >= zone.depthMin && depthM < zone.depthMax,
        )
        const met = all.filter(({ id }) => discovered.includes(id))
        return (
          <section key={zone.id}>
            <h3>
              {zone.name}
              <span>
                {met.length} of {all.length}
              </span>
            </h3>
            <ul>
              {met.map((creature) => (
                <Row creature={creature} key={creature.id} met={false} />
              ))}
            </ul>
          </section>
        )
      })}
      {discovered.length > 0 ? (
        <button className="list-panel__clear" onClick={clear} type="button">
          Empty the logbook
        </button>
      ) : null}
      <CloseButton />
    </section>
  )
}
