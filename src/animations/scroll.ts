import gsap from 'gsap'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useExploration } from '../stores/exploration'
import { DURATION, EASE } from './easing'

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin)

/** Writes normalised scroll to the store. Returns the clean-up. */
export function watchScroll(page: HTMLElement): () => void {
  const write = (self: ScrollTrigger) =>
    useExploration.setState({ progress: self.progress })
  const trigger = ScrollTrigger.create({
    trigger: page,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: write,
    onRefresh: write,
  })
  // The page height depends on the window shape, so measure again when it changes.
  const observer = new ResizeObserver(() => ScrollTrigger.refresh())
  observer.observe(page)

  return () => {
    observer.disconnect()
    trigger.kill()
    gsap.killTweensOf(window)
  }
}

export function scrollToProgress(progress: number, instant: boolean): void {
  const range = document.documentElement.scrollHeight - window.innerHeight
  const y = progress * range

  gsap.killTweensOf(window)
  if (instant) {
    window.scrollTo(0, y)
    return
  }
  gsap.to(window, {
    scrollTo: { y, autoKill: true },
    duration: DURATION.jump,
    ease: EASE.settle,
  })
}
