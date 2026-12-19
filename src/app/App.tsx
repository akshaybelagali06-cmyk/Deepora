import { useEffect, useRef } from 'react'
import { mountScrollDescent } from '../animations/scrollDescent'
import { DepthHud } from '../components/DepthHud'
import { ZoneAnnouncer } from '../components/ZoneAnnouncer'
import { ZoneNav } from '../components/ZoneNav'
import { OceanCanvas } from '../experience/OceanCanvas'

export function App() {
  const trackRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const track = trackRef.current
    if (!track) {
      return
    }

    return mountScrollDescent(track)
  }, [])

  return (
    <main
      aria-describedby="experience-description"
      aria-labelledby="experience-title"
      className="experience-shell"
    >
      <a className="skip-link" href="#zone-navigation">
        Skip to depth navigation
      </a>
      <h1 className="visually-hidden" id="experience-title">
        Deepora ocean exploration
      </h1>
      <p className="visually-hidden" id="experience-description" tabIndex={-1}>
        A scroll-driven underwater descent from the sunlit ocean surface at 0 metres
        through the epipelagic, mesopelagic, bathypelagic, abyssopelagic, and
        hadalpelagic zones down to 10,935 metres. Use native scroll or the ocean depth
        zones navigation to move between depths.
      </p>
      <OceanCanvas />
      <div className="descent-track" ref={trackRef} aria-hidden="true" />
      <div className="hud-layer">
        <DepthHud />
        <ZoneNav />
        <ZoneAnnouncer />
      </div>
    </main>
  )
}
