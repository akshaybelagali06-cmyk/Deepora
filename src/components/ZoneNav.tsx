import type { KeyboardEvent } from 'react'
import { useRef } from 'react'
import { scrollToZone } from '../animations/scrollDescent'
import { ZONES } from '../data/zones'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { useExplorationStore } from '../stores/explorationStore'

const NUMBER_FORMATTER = new Intl.NumberFormat('en-US')

export function ZoneNav() {
  const currentZoneId = useExplorationStore((state) => state.currentZoneId)
  const reducedMotion = usePrefersReducedMotion()
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([])

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = -1
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (index + 1) % ZONES.length
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + ZONES.length) % ZONES.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = ZONES.length - 1
    }

    if (nextIndex >= 0) {
      event.preventDefault()
      buttonRefs.current[nextIndex]?.focus()
    }
  }

  return (
    <nav
      aria-label="Ocean depth zones"
      className="zone-nav"
      id="zone-navigation"
      tabIndex={-1}
    >
      <ul className="zone-nav__list">
        {ZONES.map((zone, index) => {
          const isActive = zone.id === currentZoneId
          return (
            <li className="zone-nav__item" key={zone.id}>
              <button
                ref={(element) => {
                  buttonRefs.current[index] = element
                }}
                aria-current={isActive ? 'location' : undefined}
                className={
                  isActive
                    ? 'zone-nav__button zone-nav__button--active'
                    : 'zone-nav__button'
                }
                type="button"
                onClick={() => scrollToZone(zone.id, reducedMotion)}
                onKeyDown={(event) => handleKeyDown(event, index)}
              >
                <span className="zone-nav__marker" aria-hidden="true" />
                <span className="zone-nav__text">
                  <span className="zone-nav__name">{zone.name}</span>
                  <span className="zone-nav__depth">
                    {NUMBER_FORMATTER.format(zone.depthMin)} m
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
