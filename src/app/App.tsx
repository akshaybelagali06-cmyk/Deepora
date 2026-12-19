import { OceanCanvas } from '../experience/OceanCanvas'

export function App() {
  return (
    <main
      aria-describedby="experience-description"
      aria-labelledby="experience-title"
      className="experience-shell"
    >
      <a className="skip-link" href="#experience-description">
        Skip the 3D scene
      </a>
      <h1 className="visually-hidden" id="experience-title">
        Deepora ocean exploration
      </h1>
      <p className="visually-hidden" id="experience-description" tabIndex={-1}>
        An underwater scene looking up toward a sunlit water surface, with soft light
        shafts descending through open water and drifting marine snow. Depth navigation
        and ocean zones are not yet available.
      </p>
      <OceanCanvas />
    </main>
  )
}
