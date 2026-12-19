import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { zoneStartProgress } from '../lib/depth'
import { useExplorationStore } from '../stores/explorationStore'
import type { ZoneId } from '../types/zone'
import { DURATIONS_MS, GSAP_EASES } from './easing'

gsap.registerPlugin(ScrollTrigger)

let activeScrollTween: gsap.core.Tween | null = null
let activeCancelCleanup: (() => void) | null = null

function cancelActiveScrollTween(): void {
  if (activeScrollTween) {
    activeScrollTween.kill()
    activeScrollTween = null
  }
  if (activeCancelCleanup) {
    activeCancelCleanup()
    activeCancelCleanup = null
  }
}

export function mountScrollDescent(triggerElement: HTMLElement): () => void {
  const ctx = gsap.context(() => {
    ScrollTrigger.create({
      trigger: triggerElement,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        useExplorationStore.getState().setProgress(self.progress)
      },
      onRefresh: (self) => {
        useExplorationStore.getState().setProgress(self.progress)
      },
    })
  }, triggerElement)

  return () => {
    cancelActiveScrollTween()
    ctx.revert()
  }
}

/**
 * Scrolls to the start of a pelagic zone. Under reduced motion (or zero duration),
 * jumps immediately; otherwise animates smoothly and cancels on user input.
 */
export function scrollToZone(zoneId: ZoneId, reducedMotion: boolean): void {
  cancelActiveScrollTween()

  const maxScroll = Math.max(
    document.documentElement.scrollHeight - window.innerHeight,
    0,
  )
  const startProgress = zoneStartProgress(zoneId)
  // Nudge past the exact boundary by 1 px for non-surface zones so pixel rounding
  // never lands at 199.9 m when jumping to 200 m.
  const targetY =
    startProgress === 0
      ? 0
      : Math.min(maxScroll, Math.ceil(startProgress * maxScroll) + 1)

  if (reducedMotion || Math.abs(targetY - window.scrollY) < 2) {
    window.scrollTo({ top: targetY, behavior: 'auto' })
    useExplorationStore.getState().setProgress(maxScroll > 0 ? targetY / maxScroll : 0)
    return
  }

  const scrollProxy = { y: window.scrollY }
  const handleUserInterrupt = () => cancelActiveScrollTween()

  window.addEventListener('wheel', handleUserInterrupt, { passive: true })
  window.addEventListener('touchstart', handleUserInterrupt, { passive: true })
  window.addEventListener('pointerdown', handleUserInterrupt, { passive: true })

  activeCancelCleanup = () => {
    window.removeEventListener('wheel', handleUserInterrupt)
    window.removeEventListener('touchstart', handleUserInterrupt)
    window.removeEventListener('pointerdown', handleUserInterrupt)
  }

  activeScrollTween = gsap.to(scrollProxy, {
    y: targetY,
    duration: DURATIONS_MS.zone / 1_000,
    ease: GSAP_EASES.zone,
    onUpdate: () => {
      window.scrollTo({ top: scrollProxy.y, behavior: 'auto' })
    },
    onComplete: () => {
      cancelActiveScrollTween()
    },
  })
}
