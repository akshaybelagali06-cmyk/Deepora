import { MAX_LOCAL_LIGHTS } from '../config/underwaterOptics'
import { GLOW_LIFE, glowBursts } from './glowBurst'
import type { Living } from './living'
import { world } from './world'

const sources = new Set<Living>()
const picked: (Living | null)[] = Array.from({ length: MAX_LOCAL_LIGHTS }, () => null)

export function registerBiolum(living: Living): () => void {
  sources.add(living)
  return () => {
    sources.delete(living)
    // Drop stale entries so a removed animal cannot keep lighting the scene.
    for (let i = 0; i < picked.length; i += 1) {
      if (picked[i] === living) picked[i] = null
    }
  }
}

function strengthOf(living: Living): number {
  if (!living.body.visible) return 0
  const opacity = living.opacity()
  if (opacity <= 0.05) return 0
  const uniforms = living.uniforms
  return (uniforms.uGlow.value * 0.55 + uniforms.uFlash.value.x * 1.25) * opacity
}

/**
 * Selects the nearest glowing animals and recent light bursts each frame without
 * allocating. Runs after actors update and before the scene is drawn.
 */
export function updateLocalLights(
  cameraX: number,
  cameraY: number,
  cameraZ: number,
  maxCount: number,
): void {
  const cap = Math.min(Math.max(maxCount, 0), MAX_LOCAL_LIGHTS)
  for (let i = 0; i < MAX_LOCAL_LIGHTS; i += 1) picked[i] = null
  let burstMask = 0
  let count = 0
  const now = world.uTime.value

  for (let slot = 0; slot < cap; slot += 1) {
    let best: Living | null = null
    let bestCost = Infinity
    for (const living of sources) {
      if (picked.includes(living)) continue
      const strength = strengthOf(living)
      if (strength <= 0.02) continue
      const position = living.actor.position
      const dx = position.x - cameraX
      const dy = position.y - cameraY
      const dz = position.z - cameraZ
      const cost = (dx * dx + dy * dy + dz * dz) / (strength + 0.05)
      if (cost < bestCost) {
        bestCost = cost
        best = living
      }
    }

    let bestBurst = -1
    let bestBurstFade = 0
    for (let index = 0; index < glowBursts.length; index += 1) {
      if ((burstMask & (1 << index)) !== 0) continue
      const burst = glowBursts[index]
      const age = now - burst.start
      if (age < 0 || age >= GLOW_LIFE) continue
      const fade = (1 - age / GLOW_LIFE) ** 3
      if (fade <= 0.03) continue
      const dx = burst.x - cameraX
      const dy = burst.y - cameraY
      const dz = burst.z - cameraZ
      const cost = (dx * dx + dy * dy + dz * dz) / (fade * 1.6 + 0.05)
      if (cost < bestCost) {
        bestCost = cost
        best = null
        bestBurst = index
        bestBurstFade = fade
      }
    }

    if (best) {
      picked[slot] = best
      const position = best.actor.position
      const color = best.uniforms.uFlashColor.value
      const power = strengthOf(best) * 1.8
      world.uLocalLightPos.value[slot].set(
        position.x,
        position.y,
        position.z,
        best.glowRadius,
      )
      world.uLocalLightColor.value[slot].set(
        color.r * power,
        color.g * power,
        color.b * power,
        0,
      )
      count += 1
    } else if (bestBurst >= 0) {
      const burst = glowBursts[bestBurst]
      burstMask |= 1 << bestBurst
      const power = bestBurstFade * (0.8 + Math.min(burst.size, 2) * 0.5)
      world.uLocalLightPos.value[slot].set(
        burst.x,
        burst.y,
        burst.z,
        Math.min(4.5, 1.2 + burst.size * 1.6),
      )
      world.uLocalLightColor.value[slot].set(
        burst.color.r * power,
        burst.color.g * power,
        burst.color.b * power,
        0,
      )
      count += 1
    } else {
      break
    }
  }

  world.uLocalLightCount.value = count
}
