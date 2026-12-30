import { useEffect, useState } from 'react'
import { ZONES } from '../data/zones'
import { useExploration } from '../stores/exploration'

/** Tells screen readers about a new zone, once the visitor has settled in it. */
export function Announcer() {
  const zoneId = useExploration((state) => state.zoneId)
  const [text, setText] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const zone = ZONES.find(({ id }) => id === zoneId)
      if (zone) setText(`${zone.name}. ${zone.summary}`)
    }, 900)
    return () => window.clearTimeout(timer)
  }, [zoneId])

  return (
    <p aria-live="polite" className="visually-hidden">
      {text}
    </p>
  )
}
