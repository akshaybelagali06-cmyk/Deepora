import { useEffect, useRef } from 'react'
import { ZONES } from '../data/zones'
import {
  depthToApproxTemperatureC,
  depthToPressureAtm,
  depthToZone,
} from '../lib/depth'
import { useExplorationStore } from '../stores/explorationStore'

const NUMBER_FORMATTER = new Intl.NumberFormat('en-US')

function formatDepth(depthMeters: number): string {
  return `${NUMBER_FORMATTER.format(Math.round(depthMeters))} m`
}

function formatPressure(depthMeters: number): string {
  return `${NUMBER_FORMATTER.format(Math.round(depthToPressureAtm(depthMeters)))} atm`
}

function formatTemperature(depthMeters: number): string {
  return `${depthToApproxTemperatureC(depthMeters).toFixed(1)} °C`
}

function formatZoneRange(depthMin: number, depthMax: number): string {
  return `${NUMBER_FORMATTER.format(depthMin)}–${NUMBER_FORMATTER.format(depthMax)} m`
}

export function DepthHud() {
  const depthRef = useRef<HTMLSpanElement>(null)
  const pressureRef = useRef<HTMLSpanElement>(null)
  const tempRef = useRef<HTMLSpanElement>(null)
  const progressTextRef = useRef<HTMLSpanElement>(null)
  const zoneNameRef = useRef<HTMLSpanElement>(null)
  const zoneCommonRef = useRef<HTMLSpanElement>(null)
  const zoneRangeRef = useRef<HTMLSpanElement>(null)
  const progressFillRef = useRef<HTMLSpanElement>(null)
  const surfaceIntroRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const syncDom = (progress: number, depthMeters: number) => {
      const zone = depthToZone(depthMeters)

      if (depthRef.current) {
        depthRef.current.textContent = formatDepth(depthMeters)
      }
      if (pressureRef.current) {
        pressureRef.current.textContent = formatPressure(depthMeters)
      }
      if (tempRef.current) {
        tempRef.current.textContent = formatTemperature(depthMeters)
      }
      if (progressTextRef.current) {
        progressTextRef.current.textContent = `${Math.round(progress * 100)}%`
      }
      if (zoneNameRef.current) {
        zoneNameRef.current.textContent = zone.name
      }
      if (zoneCommonRef.current) {
        zoneCommonRef.current.textContent = zone.commonName
      }
      if (zoneRangeRef.current) {
        zoneRangeRef.current.textContent = formatZoneRange(zone.depthMin, zone.depthMax)
      }
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleY(${progress.toFixed(4)})`
      }
      if (surfaceIntroRef.current) {
        const introOpacity = Math.max(0, Math.min(1, 1 - progress / 0.055))
        surfaceIntroRef.current.style.opacity = introOpacity.toFixed(3)
        surfaceIntroRef.current.style.transform = `translate3d(0, ${(progress * -80).toFixed(1)}px, 0)`
      }
    }

    const initial = useExplorationStore.getState()
    syncDom(initial.progress, initial.depthMeters)

    return useExplorationStore.subscribe((state) => {
      syncDom(state.progress, state.depthMeters)
    })
  }, [])

  const initialZone = ZONES[0]

  return (
    <>
      <aside aria-label="Current ocean depth telemetry" className="depth-hud">
        <div className="depth-hud__track" aria-hidden="true">
          <span className="depth-hud__track-fill" ref={progressFillRef} />
        </div>
        <div className="depth-hud__body">
          <div className="depth-hud__zone">
            <span className="depth-hud__zone-name" ref={zoneNameRef}>
              {initialZone.name}
            </span>
            <span className="depth-hud__zone-common" ref={zoneCommonRef}>
              {initialZone.commonName}
            </span>
            <span className="depth-hud__zone-range" ref={zoneRangeRef}>
              {formatZoneRange(initialZone.depthMin, initialZone.depthMax)}
            </span>
          </div>

          <dl className="depth-hud__metrics">
            <div className="depth-hud__metric">
              <dt className="depth-hud__label">Depth</dt>
              <dd className="depth-hud__readout depth-hud__readout--primary">
                <span ref={depthRef}>0 m</span>
              </dd>
            </div>
            <div className="depth-hud__metric">
              <dt className="depth-hud__label">Descent</dt>
              <dd className="depth-hud__readout">
                <span ref={progressTextRef}>0%</span>
              </dd>
            </div>
            <div className="depth-hud__metric">
              <dt className="depth-hud__label">Approx. pressure</dt>
              <dd className="depth-hud__readout">
                <span ref={pressureRef}>1 atm</span>
              </dd>
            </div>
            <div className="depth-hud__metric">
              <dt className="depth-hud__label">Approx. temp</dt>
              <dd className="depth-hud__readout">
                <span ref={tempRef}>22.0 °C</span>
              </dd>
            </div>
          </dl>
        </div>
      </aside>

      <div className="surface-intro" ref={surfaceIntroRef} aria-hidden="true">
        <p className="surface-intro__title">Deepora</p>
        <p className="surface-intro__tagline">Beyond the surface. Into the unknown.</p>
        <p className="surface-intro__cue">Scroll to descend</p>
      </div>
    </>
  )
}
