import { lazy, Suspense, useState } from 'react'
import { TextVersion } from '../ui/TextVersion'
import { SceneBoundary } from './SceneBoundary'
import { supportsWebGL } from './webgl'

const Dive = lazy(() => import('./Dive'))

const NO_WEBGL =
  'Your browser cannot show the 3D dive. Turn on hardware acceleration in its settings, or read the dive here.'
const BROKEN =
  'The 3D dive stopped working. Reload the page to try again, or read it here.'

export function App() {
  const [reason, setReason] = useState<string | null>(() =>
    supportsWebGL() ? null : NO_WEBGL,
  )
  const [reading, setReading] = useState(false)

  if (reason !== null || reading) {
    return (
      <main>
        <TextVersion reason={reason ?? undefined} />
        {reason === null ? (
          <button
            className="return-button"
            onClick={() => setReading(false)}
            type="button"
          >
            Return to the 3D dive
          </button>
        ) : null}
      </main>
    )
  }

  return (
    <main className="experience-shell">
      <button className="skip-link" onClick={() => setReading(true)} type="button">
        Read the dive as text
      </button>
      <SceneBoundary onFail={() => setReason(BROKEN)}>
        <Suspense fallback={<p className="loading">Filling the tanks</p>}>
          <Dive onFail={() => setReason(BROKEN)} />
        </Suspense>
      </SceneBoundary>
    </main>
  )
}
