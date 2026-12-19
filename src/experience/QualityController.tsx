import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { QUALITY_SETTINGS } from '../config/quality'
import { createQualityState, resetQualityWindow, sampleQuality } from '../lib/quality'
import type { QualityTier } from '../types/quality-tier'

interface QualityControllerProps {
  tier: QualityTier
  onTierChange: (tier: QualityTier) => void
}

const WARMUP_MS = 2_000

export function QualityController({ tier, onTierChange }: QualityControllerProps) {
  const setDpr = useThree((state) => state.setDpr)
  const qualityStateRef = useRef(createQualityState(tier))
  const warmupMsRef = useRef(0)

  useEffect(() => {
    if (qualityStateRef.current.tier !== tier) {
      qualityStateRef.current.tier = tier
      resetQualityWindow(qualityStateRef.current)
    }

    const cap = QUALITY_SETTINGS[tier].devicePixelRatioMax
    setDpr(Math.min(window.devicePixelRatio || 1, cap))
  }, [setDpr, tier])

  useFrame((_, delta) => {
    if (warmupMsRef.current < WARMUP_MS) {
      warmupMsRef.current += Math.min(delta, 0.25) * 1_000
      return
    }

    const nextTier = sampleQuality(qualityStateRef.current, delta * 1_000)

    if (nextTier !== null) {
      onTierChange(nextTier)
    }
  })

  return null
}
