import { lazy, Suspense, useState } from 'react'
import { QUALITY_SETTINGS } from '../config/quality'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { useSceneTextures } from '../hooks/useSceneTextures'
import type { QualityTier } from '../types/quality-tier'
import { CameraRig } from './CameraRig'
import { MarineSnow } from './MarineSnow'
import { QualityController } from './QualityController'
import { RenderPipeline } from './RenderPipeline'
import { WaterSurface } from './WaterSurface'

const LazyDevFpsCounter = import.meta.env.DEV
  ? lazy(() => import('./DevFpsCounter'))
  : null

export function OceanScene() {
  const [qualityTier, setQualityTier] = useState<QualityTier>('medium')
  const reducedMotion = usePrefersReducedMotion()
  const textures = useSceneTextures()
  const qualitySettings = QUALITY_SETTINGS[qualityTier]

  if (!textures) {
    return null
  }

  return (
    <>
      <QualityController tier={qualityTier} onTierChange={setQualityTier} />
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
