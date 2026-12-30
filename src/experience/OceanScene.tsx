import { useState } from 'react'
import { QUALITY_SETTINGS } from '../config/quality'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { useSceneTextures } from '../hooks/useSceneTextures'
import type { QualityTier } from '../types/quality-tier'
import { CameraRig } from './CameraRig'
import { Creatures } from './Creatures'
import { MarineSnow } from './MarineSnow'
import { MarkerTracker } from './MarkerTracker'
import { QualityController } from './QualityController'
import { RenderPipeline } from './RenderPipeline'
import { WaterSurface } from './WaterSurface'
import { WorldLight } from './WorldLight'

export function OceanScene() {
  const [qualityTier, setQualityTier] = useState<QualityTier>('medium')
  const reducedMotion = usePrefersReducedMotion()
  const textures = useSceneTextures()

  if (!textures) {
    return null
  }

  return (
    <>
      <QualityController tier={qualityTier} onTierChange={setQualityTier} />
      <CameraRig reducedMotion={reducedMotion} />
      <WorldLight reducedMotion={reducedMotion} textures={textures} />
      <WaterSurface textures={textures} />
      <Creatures reducedMotion={reducedMotion} />
      <MarineSnow
        particleCount={QUALITY_SETTINGS[qualityTier].particleCount}
        textures={textures}
      />
      <MarkerTracker />
      <RenderPipeline textures={textures} qualityTier={qualityTier} />
    </>
  )
}
