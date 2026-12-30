import { markers } from '../experience/stops'
import { findStop } from '../lib/descent'
import { metres } from '../lib/format'
import { useExploration } from '../stores/exploration'

function track(id: string) {
  return (element: HTMLElement | null) => {
    if (element) markers.set(id, element)
    else markers.delete(id)
  }
}

/** One page button over each animal, so mouse, touch, keyboard and speech all work. */
export function Markers() {
  const activeIds = useExploration((state) => state.activeIds)
  const meet = useExploration((state) => state.meet)
  const discovered = useExploration((state) => state.discovered)

  return (
    <div className="markers">
      {activeIds.map((id) => {
        const stop = findStop(id)
        if (!stop) return null
        if (stop.kind === 'milestone') {
          const { name, text, depthM, sourceName, sourceUrl } = stop.milestone
          return (
            <article className="milestone" hidden key={id} ref={track(id)}>
              <h2>{name}</h2>
              <p className="milestone__depth">{metres(depthM)}</p>
              <p>{text}</p>
              <a href={sourceUrl} rel="noreferrer" target="_blank">
                Source: {sourceName}
              </a>
            </article>
          )
        }
        return (
          <button
            aria-label={`Meet the ${stop.creature.name}, ${metres(stop.depthM)}`}
            className="marker"
            hidden
            id={`meet-${id}`}
            key={id}
            onClick={() => meet(id)}
            ref={track(id)}
            type="button"
          >
            <span className="marker__label">
              <span className="marker__name">{stop.creature.name}</span>
              <span className="marker__depth">
                {metres(stop.depthM)}
                {discovered.includes(id) ? ', in your logbook' : ''}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
