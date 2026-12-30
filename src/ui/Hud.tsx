import { useEffect, useRef } from 'react'
import { ZONES } from '../data/zones'
import { readouts } from '../experience/stops'
import { useExploration } from '../stores/exploration'

/** The instrument cluster. Numbers are written straight to these elements each frame. */
export function Hud() {
  const zoneId = useExploration((state) => state.zoneId)
  const zone = ZONES.find(({ id }) => id === zoneId) ?? ZONES[0]
  const depth = useRef<HTMLElement>(null)
  const pressure = useRef<HTMLElement>(null)
  const temperature = useRef<HTMLElement>(null)

  useEffect(() => {
    readouts.depth = depth.current
    readouts.pressure = pressure.current
    readouts.temperature = temperature.current
    return () => {
      readouts.depth = readouts.pressure = readouts.temperature = null
    }
  }, [])

  return (
    <section aria-label="Submarine display" className="hud">
      <p className="hud__depth">
        <span className="visually-hidden">Depth </span>
        <span ref={depth}>0</span>
        <span className="hud__unit"> m</span>
      </p>
      <p className="hud__zone">{zone.name}</p>
      <dl className="hud__list">
        <div>
          <dt>Pressure</dt>
          <dd>
            <span ref={pressure}>1</span> atm
          </dd>
        </div>
        <div>
          <dt>Water, about</dt>
          <dd>
            <span ref={temperature}>26</span> °C
          </dd>
        </div>
      </dl>
    </section>
  )
}
