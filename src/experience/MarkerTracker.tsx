import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { Vector3 } from 'three'
import { approximateTemperatureC, pressureAtm } from '../lib/environment'
import { LAYOUT } from '../lib/descent'
import { useExploration } from '../stores/exploration'
import { markers, pointMarkers, presences, readouts } from './stops'
import { stage } from './world'

const MIN_TARGET_PX = 64
/** Height of the zone line, as a share of the window. Same as in ui.css. */
const LINE_SHARE = 0.72
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

function write(element: HTMLElement | null, text: string) {
  if (element && element.textContent !== text) element.textContent = text
}

/** Keeps the page's buttons on top of the animals and body points they belong to. */
export function MarkerTracker() {
  const size = useThree((state) => state.size)
  const at = useRef(new Vector3())
  const spotAt = useRef(new Vector3())

  useFrame(({ camera }) => {
    const { focusId } = useExploration.getState()
    const { depthM } = stage
    write(readouts.depth, number.format(depthM))
    write(readouts.pressure, number.format(pressureAtm(depthM)))
    write(readouts.temperature, decimal.format(approximateTemperatureC(depthM)))
    if (readouts.marker) {
      const share = stage.y / LAYOUT.length
      readouts.marker.style.transform = `translateY(${(share * size.height * LINE_SHARE).toFixed(1)}px)`
    }

    const place = (element: HTMLElement, target: Vector3) => {
      at.current.copy(target).project(camera)
      const x = ((at.current.x + 1) / 2) * size.width
      const y = ((1 - at.current.y) / 2) * size.height
      element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`
      return at.current.z < 1
    }

    const perUnit =
      size.height /
      (2 * Math.tan((('fov' in camera ? camera.fov : 50) * Math.PI) / 360))

    for (const [id, element] of markers) {
      const presence = presences.get(id)
      const story = element.classList.contains('milestone')
      const hidden = focusId !== null || (!presence && !story)
      if (element.hidden !== hidden) element.hidden = hidden
      if (hidden) continue
      if (!presence) {
        // Stories have no body of their own, so they follow their place in the dive.
        // Beside the picture on a wide screen, under it on a tall one.
        const wide = size.width >= size.height
        spotAt.current.set(
          stage.viewWidth * (wide ? -0.24 : -0.11),
          -(LAYOUT.y.get(id) ?? 0) - (wide ? 0 : stage.viewHeight * 0.2),
          0,
        )
        place(element, spotAt.current)
        continue
      }
      place(element, presence.position)
      const distance = camera.position.distanceTo(presence.position)
      const scale = perUnit / distance
      const width = Math.max(presence.length * scale * 0.9, MIN_TARGET_PX)
      const height = Math.max(presence.height * scale, MIN_TARGET_PX)
      element.style.width = `${width.toFixed(0)}px`
      element.style.height = `${height.toFixed(0)}px`
    }

    const focused = focusId ? presences.get(focusId) : undefined
    for (const [key, element] of pointMarkers) {
      const target = focused?.points[key]
      element.hidden = !target
      if (target) place(element, target)
    }
  }, -0.5)

  return null
}
