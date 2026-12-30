import { useEffect, useRef } from 'react'
import { LAYOUT } from '../lib/descent'
import { stage } from '../experience/world'
import { useExploration } from '../stores/exploration'

const TURN = 0.0075
const STEP = 0.22
/** Scrolling this far, in world units, means the visitor wants to move on. */
const LEAVE_AFTER = 0.7
/** A scroll that began before the click may still be rolling out. */
const ROLL_OUT_MS = 500

const limit = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max)

function zoom(factor: number) {
  stage.orbitZoom = limit(stage.orbitZoom * factor, 0.55, 1.8)
}

/** Drag, arrow keys and buttons to look around the animal. Vertical swipes still scroll. */
export function OrbitArea({ name }: { name: string }) {
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null)

  useEffect(() => {
    stage.orbitYaw = 0
    stage.orbitPitch = 0.06
    stage.orbitZoom = 1
    const opened = performance.now()
    let from = useExploration.getState().progress
    const unsubscribe = useExploration.subscribe(({ progress, leave, focusId }) => {
      if (performance.now() - opened < ROLL_OUT_MS) from = progress
      if (focusId && Math.abs(progress - from) * LAYOUT.length > LEAVE_AFTER) leave()
    })
    const keys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') useExploration.getState().leave()
      if (event.key === '+' || event.key === '=') zoom(0.88)
      if (event.key === '-') zoom(1.14)
    }
    window.addEventListener('keydown', keys)
    return () => {
      unsubscribe()
      window.removeEventListener('keydown', keys)
      stage.orbitYaw = stage.orbitPitch = 0
      stage.orbitZoom = 1
    }
  }, [])

  return (
    <>
      <div
        aria-label={`Look around the ${name}. Use the arrow keys to turn, plus and minus to zoom.`}
        className="orbit"
        onKeyDown={(event) => {
          const turns: Record<string, [number, number]> = {
            ArrowLeft: [-STEP, 0],
            ArrowRight: [STEP, 0],
            ArrowUp: [0, STEP],
            ArrowDown: [0, -STEP],
          }
          const turn = turns[event.key]
          if (!turn) return
          event.preventDefault()
          stage.orbitYaw += turn[0]
          stage.orbitPitch = limit(stage.orbitPitch + turn[1], -1.1, 1.1)
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, y: event.clientY, moved: 0 }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          const last = drag.current
          if (!last) return
          const dx = event.clientX - last.x
          const dy = event.clientY - last.y
          stage.orbitYaw -= dx * TURN
          if (event.pointerType !== 'touch') {
            stage.orbitPitch = limit(stage.orbitPitch + dy * TURN, -1.1, 1.1)
          }
          drag.current = {
            x: event.clientX,
            y: event.clientY,
            moved: last.moved + Math.abs(dx) + Math.abs(dy),
          }
        }}
        onPointerUp={() => {
          // A tap on open water, not a drag, goes back to the dive.
          if (drag.current && drag.current.moved < 6) useExploration.getState().leave()
          drag.current = null
        }}
        role="application"
        tabIndex={0}
      />
      <div aria-label="Zoom" className="zoom" role="group">
        <button onClick={() => zoom(0.85)} type="button">
          Closer
        </button>
        <button onClick={() => zoom(1.18)} type="button">
          Further
        </button>
      </div>
    </>
  )
}
