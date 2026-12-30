import { useEffect, useState } from 'react'
import { scrollToProgress } from '../animations/scroll'
import { DURATION } from '../animations/easing'
import { progressOf } from '../lib/descent'
import { useExploration } from '../stores/exploration'

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function goTo(progress: number): void {
  useExploration.getState().leave()
  useExploration.getState().setPanel(null)
  scrollToProgress(progress, prefersReducedMotion())
}

/** Travels to an animal and opens it once the submarine has arrived. */
export function visit(id: string): void {
  goTo(progressOf(id))
  const wait = prefersReducedMotion() ? 60 : DURATION.jump * 1_000 + 250
  window.setTimeout(() => useExploration.getState().meet(id), wait)
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const list = window.matchMedia(query)
    const update = () => setMatches(list.matches)
    update()
    list.addEventListener('change', update)
    return () => list.removeEventListener('change', update)
  }, [query])
  return matches
}
