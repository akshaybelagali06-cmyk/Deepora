import { useEffect, useRef } from 'react'
import { watchScroll } from '../animations/scroll'
import { DISPLAY_MAX_DEPTH_M } from '../data/zones'
import { OceanCanvas } from '../experience/OceanCanvas'
import { stage } from '../experience/world'
import { viewHeight } from '../config/view'
import { LAYOUT } from '../lib/descent'
import { metres } from '../lib/format'
import { useExploration } from '../stores/exploration'
import { Announcer } from '../ui/Announcer'
import { Controls } from '../ui/Controls'
import { CreaturePanel } from '../ui/CreaturePanel'
import { Hud } from '../ui/Hud'
import { Logbook, SearchPanel } from '../ui/ListPanel'
import { Markers } from '../ui/Markers'
import { Soundscape } from '../ui/Soundscape'
import { ZoneLine } from '../ui/ZoneLine'

/** Page height that makes one screen of scrolling equal one screen of water. */
function usePageHeight() {
  const page = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = page.current
    if (!element) return
    let width = 0
    const measure = () => {
      // Phone toolbars change the height while scrolling; only react to a new width.
      if (window.innerWidth === width) return
      width = window.innerWidth
      const screens = LAYOUT.length / viewHeight(window.innerWidth / window.innerHeight)
      element.style.height = `${Math.round((screens + 1) * window.innerHeight)}px`
    }
    measure()
    const stop = watchScroll(element)
    window.addEventListener('resize', measure)
    return () => {
      stop()
      window.removeEventListener('resize', measure)
    }
  }, [])
  return page
}

function usePointer() {
  useEffect(() => {
    const move = (event: PointerEvent) => {
      const x = (event.clientX / window.innerWidth) * 2 - 1
      const y = 1 - (event.clientY / window.innerHeight) * 2
      stage.pointerSpeed += Math.hypot(x - stage.pointer.x, y - stage.pointer.y)
      stage.pointer.set(x, y)
      stage.pointerActive = true
    }
    const rest = () => {
      stage.pointerActive = false
    }
    const lift = (event: PointerEvent) => {
      if (event.pointerType === 'touch') rest()
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', move, { passive: true })
    window.addEventListener('pointerup', lift, { passive: true })
    window.addEventListener('pointercancel', rest, { passive: true })
    document.documentElement.addEventListener('pointerleave', rest)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
      window.removeEventListener('pointerup', lift)
      window.removeEventListener('pointercancel', rest)
      document.documentElement.removeEventListener('pointerleave', rest)
    }
  }, [])
}

export default function Dive({ onFail }: { onFail: () => void }) {
  const page = usePageHeight()
  usePointer()
  const panel = useExploration((state) => state.panel)
  const focused = useExploration((state) => state.focusId !== null)

  return (
    <>
      <OceanCanvas onLost={onFail} />
      <div className="page" ref={page}>
        <header className="intro">
          <h1>Deepora</h1>
          <p>
            Scroll down through {metres(DISPLAY_MAX_DEPTH_M)} of water. Point your lamp
            at the animals, and open one to meet it.
          </p>
        </header>
        <footer className="ending">
          <h2>The bottom</h2>
          <p>
            This is the Challenger Deep in the Mariana Trench. Every animal you passed
            lives at the depth you met it, and every fact links to its source.
          </p>
        </footer>
      </div>
      <div className="overlay" data-focused={focused || undefined}>
        <Markers />
        <Hud />
        <ZoneLine />
        <Controls />
        {panel === 'search' ? <SearchPanel /> : null}
        {panel === 'logbook' ? <Logbook /> : null}
        <CreaturePanel />
        <Announcer />
        <Soundscape />
      </div>
    </>
  )
}
