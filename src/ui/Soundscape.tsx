import { useEffect } from 'react'
import { DISTANT_SONG } from '../data/voices'
import { stage } from '../experience/world'
import { startSoundscape } from '../lib/soundscape'
import { useExploration } from '../stores/exploration'

/** Plays the sea while sound is on. Browsers allow this because the visitor asked. */
export function Soundscape() {
  const soundOn = useExploration((state) => state.soundOn)
  useEffect(() => {
    if (!soundOn) return
    return startSoundscape(() => stage.depthM, DISTANT_SONG)
  }, [soundOn])
  return null
}
