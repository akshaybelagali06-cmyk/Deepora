import { lazy, Suspense } from 'react'
import { QUALITY_SETTINGS } from '../config/quality'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import type { SceneTextures } from '../hooks/useSceneTextures'
import type { QualityTier } from '../types/quality-tier'
import { CameraRig } from './CameraRig'
import { MarineSnow } from './MarineSnow'
import { QualityController } from './QualityController'
import { RenderPipeline } from './RenderPipeline'
import { WaterSurface } from './WaterSurface'

interface OceanSceneProps {
  textures: SceneTextures | null
  qualityTier: QualityTier
  onTierChange: (tier: QualityTier) => void
}

const LazyDevFpsCounter = import.meta.env.DEV
  ? lazy(() => import('./DevFpsCounter'))
  : null

export function OceanScene({ textures, qualityTier, onTierChange }: OceanSceneProps) {
  const reducedMotion = usePrefersReducedMotion()
  const qualitySettings = QUALITY_SETTINGS[qualityTier]

  if (!textures) {
    return null
  }

  return (
    <>
      <QualityController tier={qualityTier} onTierChange={onTierChange} />
      <WaterSurface reducedMotion={reducedMotion} textures={textures} />
      <MarineSnow
        reducedMotion={reducedMotion}
        particleCount={qualitySettings.particleCount}
        textures={textures}
      />
      <CameraRig reducedMotion={reducedMotion} />
      <RenderPipeline
        textures={textures}
        qualityTier={qualityTier}
        reducedMotion={reducedMotion}
      />
      {LazyDevFpsCounter ? (
        <Suspense fallback={null}>
          <LazyDevFpsCounter />
        </Suspense>
      ) : null}
    </>
  )
}
