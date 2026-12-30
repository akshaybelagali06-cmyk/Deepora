import { CREATURES } from '../data/creatures'
import { useExploration } from '../stores/exploration'
import type { Panel } from '../stores/exploration'

export function Controls() {
  const panel = useExploration((state) => state.panel)
  const setPanel = useExploration((state) => state.setPanel)
  const lampOn = useExploration((state) => state.lampOn)
  const soundOn = useExploration((state) => state.soundOn)
  const toggleLamp = useExploration((state) => state.toggleLamp)
  const toggleSound = useExploration((state) => state.toggleSound)
  const found = useExploration((state) => state.discovered.length)
  const toggle = (next: Panel) => setPanel(panel === next ? null : next)

  return (
    <div aria-label="Controls" className="controls" role="toolbar">
      <button
        aria-expanded={panel === 'search'}
        onClick={() => toggle('search')}
        type="button"
      >
        Find an animal
      </button>
      <button
        aria-expanded={panel === 'logbook'}
        onClick={() => toggle('logbook')}
        type="button"
      >
        Logbook{' '}
        <span className="controls__count">
          {found} of {CREATURES.length}
        </span>
      </button>
      <button aria-pressed={lampOn} onClick={toggleLamp} type="button">
        Lamp {lampOn ? 'on' : 'off'}
      </button>
      <button aria-pressed={soundOn} onClick={toggleSound} type="button">
        Sound {soundOn ? 'on' : 'off'}
      </button>
    </div>
  )
}
