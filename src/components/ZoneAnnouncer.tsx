import { useEffect, useRef, useState } from 'react'
import { ZONES } from '../data/zones'
import { useExplorationStore } from '../stores/explorationStore'

const ANNOUNCEMENT_THROTTLE_MS = 1_000
const NUMBER_FORMATTER = new Intl.NumberFormat('en-US')

export function ZoneAnnouncer() {
  const currentZoneId = useExplorationStore((state) => state.currentZoneId)
  const [announcement, setAnnouncement] = useState('')
  const isFirstRenderRef = useRef(true)

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false
      return
    }

    const timer = window.setTimeout(() => {
      const zone = ZONES.find((entry) => entry.id === currentZoneId)
      if (!zone) {
        return
      }
      setAnnouncement(
        `Entered ${zone.name}, ${zone.commonName}, ${NUMBER_FORMATTER.format(zone.depthMin)} to ${NUMBER_FORMATTER.format(zone.depthMax)} metres.`,
      )
    }, ANNOUNCEMENT_THROTTLE_MS)

    return () => {
      window.clearTimeout(timer)
    }
  }, [currentZoneId])

  return (
    <div aria-atomic="true" aria-live="polite" className="visually-hidden">
      {announcement}
    </div>
  )
}
