import { useEffect, useRef, useState } from 'react'
import { VOICES } from '../data/voices'

/** A real recording of this animal, when a free one exists. */
export function Voice({ id, name }: { id: string; name: string }) {
  const voice = VOICES[id]
  const audio = useRef<HTMLAudioElement>(null)
  const [state, setState] = useState<'quiet' | 'playing' | 'failed'>('quiet')

  useEffect(() => {
    const element = audio.current
    return () => element?.pause()
  }, [])

  if (!voice) return null

  const toggle = () => {
    const element = audio.current
    if (!element) return
    if (state === 'playing') {
      element.pause()
      element.currentTime = 0
      return
    }
    element.play().catch((error: unknown) => {
      console.error(`The recording of ${name} did not play.`, error)
      setState('failed')
    })
  }

  return (
    <div className="voice">
      <button aria-pressed={state === 'playing'} onClick={toggle} type="button">
        {state === 'playing' ? 'Stop the recording' : 'Hear a real recording'}
      </button>
      <p>
        {state === 'failed' ? 'This browser could not play the recording.' : voice.note}{' '}
        <a href={voice.sourceUrl} rel="noreferrer" target="_blank">
          Recorded by NOAA
        </a>
      </p>
      <audio
        onEnded={() => setState('quiet')}
        onPause={() => setState('quiet')}
        onPlay={() => setState('playing')}
        preload="none"
        ref={audio}
        src={voice.file}
      />
    </div>
  )
}
