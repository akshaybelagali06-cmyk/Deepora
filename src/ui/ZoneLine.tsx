import { useEffect, useRef } from 'react'
import { ZONES } from '../data/zones'
import { readouts } from '../experience/stops'
import { depthToScroll } from '../lib/depth'
import { LAYOUT } from '../lib/descent'
import { useExploration } from '../stores/exploration'
import { goTo } from './navigation'

const STARTS = ZONES.map(({ depthMin }) => depthToScroll(depthMin, LAYOUT.knots))

/** The whole dive as one line: five zones, and where the submarine is now. */
export function ZoneLine() {
  const zoneId = useExploration((state) => state.zoneId)
  const marker = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    readouts.marker = marker.current
    return () => {
      readouts.marker = null
    }
  }, [])

  return (
    <nav aria-label="Ocean zones" className="zone-line">
      <span aria-hidden="true" className="zone-line__marker" ref={marker} />
      <ol>
        {ZONES.map((zone, index) => (
          <li key={zone.id} style={{ top: `${STARTS[index] * 100}%` }}>
            <button
              aria-current={zone.id === zoneId ? 'location' : undefined}
              onClick={() => goTo(STARTS[index])}
              type="button"
            >
              {zone.name.replace(' zone', '')}
              <span className="visually-hidden">
                {' '}
                zone, from {zone.depthMin.toLocaleString('en-US')} metres
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}
