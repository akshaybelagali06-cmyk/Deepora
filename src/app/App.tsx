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
        The Deepora ocean canvas is currently an empty scaffold. The scene and depth
        navigation are planned for later phases.
      </p>
      <OceanCanvas />
    </main>
  )
}
