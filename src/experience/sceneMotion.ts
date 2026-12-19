import { MathUtils } from 'three'

export const MAX_SCENE_FRAME_DELTA = 0.1
export const PROGRESS_DAMP_LAMBDA = 4.8

export function dampSceneProgress(
  current: number,
  target: number,
  delta: number,
  reducedMotion: boolean,
): number {
  if (reducedMotion) {
    return target
  }
  const safeDelta = Math.min(delta, MAX_SCENE_FRAME_DELTA)
  return MathUtils.damp(current, target, PROGRESS_DAMP_LAMBDA, safeDelta)
}
