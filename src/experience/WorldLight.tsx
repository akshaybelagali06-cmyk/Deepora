import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Color, MathUtils, Vector3 } from 'three'
import type { SceneTextures } from '../hooks/useSceneTextures'
import { depthToZone, scrollToDepth } from '../lib/depth'
import { LAYOUT, STOPS } from '../lib/descent'
import { depthEffectWeightsAt } from '../lib/underwaterEffects'
import { createTokenColor } from '../lib/designTokens'
import { daylightAt, lampAt, waterGlowAt } from '../lib/environment'
import { useExploration } from '../stores/exploration'
import { presences } from './stops'
import { stage, world } from './world'

const { damp, clamp } = MathUtils
/** How fast water swallows red, green and blue, per metre of depth. */
const ABSORPTION = [0.03, 0.0072, 0.0034] as const
const MAX_FRAME_DELTA = 0.1

const beam = new Vector3()
const right = new Vector3()
const up = new Vector3()

/** The only writer of the light, water and pointer values that shaders share. */
export function WorldLight({
  textures,
  reducedMotion,
}: {
  textures: SceneTextures
  reducedMotion: boolean
}) {
  const gl = useThree((state) => state.gl)
  const colors = useMemo(
    () => ({
      surface: createTokenColor('--color-depth-surface'),
      upper: createTokenColor('--color-depth-200m'),
      middle: createTokenColor('--color-depth-1000m'),
      deep: createTokenColor('--color-depth-4000m'),
      ink: createTokenColor('--color-ocean-ink'),
      tint: new Color(),
    }),
    [],
  )

  useEffect(() => {
    world.uSkinDetail.value = textures.skinDetail
    world.uCausticsTile.value = textures.causticsTile
    world.uDetailNoise.value = textures.detailNoise
    world.uRockColor.value = textures.rockColor
    world.uRockRelief.value = textures.rockRelief
    world.uMudColor.value = textures.mudColor
    world.uMudRelief.value = textures.mudRelief
    // Sent to the graphics card now, not at the first rock, where it would stutter.
    for (const texture of Object.values(textures)) gl.initTexture(texture)
  }, [textures, gl])

  useFrame((state, delta) => {
    const dt = Math.min(delta, MAX_FRAME_DELTA)
    const store = useExploration.getState()
    if (!reducedMotion) world.uTime.value += dt

    const depthM = scrollToDepth(stage.y / LAYOUT.length, LAYOUT.knots)
    stage.depthM = depthM
    const zoneId = depthToZone(depthM).id
    if (zoneId !== store.zoneId) useExploration.setState({ zoneId })

    const day = daylightAt(depthM)
    const spectral = world.uDay.value.set(
      Math.exp(-ABSORPTION[0] * depthM),
      Math.exp(-ABSORPTION[1] * depthM),
      Math.exp(-ABSORPTION[2] * depthM),
    )
    spectral.multiplyScalar(day * 1.35)
    const effects = depthEffectWeightsAt(depthM)
    world.uCaustics.value = 1.5
    world.uEffectWeights.value.set(
      effects.caustics,
      effects.shadows,
      effects.biolum,
      effects.refraction,
    )

    const glow = waterGlowAt(depthM)
    // Open water turns from teal to blue as green light dies out, then to black.
    colors.tint.setRGB(
      glow * Math.exp(-depthM / 90),
      glow * (0.42 + 0.58 * Math.exp(-depthM / 260)),
      glow,
    )
    world.uWaterTint.value.copy(colors.tint)
    world.uWaterUp.value.copy(colors.surface).multiply(colors.tint).multiplyScalar(0.8)
    world.uWaterSide.value
      .copy(colors.middle)
      .lerp(colors.upper, 0.34)
      .multiply(colors.tint)
    world.uWaterDown.value.copy(colors.ink).lerp(colors.deep, 0.3).multiply(colors.tint)

    // The lamp hangs beside the window and leans towards the pointer.
    const camera = state.camera
    right.setFromMatrixColumn(camera.matrixWorld, 0)
    up.setFromMatrixColumn(camera.matrixWorld, 1)
    camera.getWorldDirection(beam)
    stage.pointerWorld
      .copy(camera.position)
      .addScaledVector(beam, camera.position.z)
      .addScaledVector(right, (stage.pointer.x * stage.viewWidth) / 2)
      .addScaledVector(up, (stage.pointer.y * stage.viewHeight) / 2)
    stage.pointerSpeed *= Math.exp(-4 * dt)

    // While an animal is being met the beam stays on its body.
    const met = store.focusId ? presences.get(store.focusId) : undefined
    const swing = met ? 0.05 : 0.2
    if (met) beam.copy(met.position).sub(camera.position).normalize()
    else beam.addScaledVector(right, 0.04).addScaledVector(up, -0.05)
    beam
      .addScaledVector(right, stage.pointer.x * swing)
      .addScaledVector(up, stage.pointer.y * swing * 0.7)
      .normalize()
    const follow = reducedMotion ? 1 : 1 - Math.exp(-3.5 * dt)
    world.uLampDirection.value.lerp(beam, follow).normalize()
    world.uLampPosition.value
      .copy(camera.position)
      .addScaledVector(right, -0.45)
      .addScaledVector(up, 0.55)
    const wanted = store.lampOn
      ? 0.3 * clamp((depthM - 12) / 60, 0, 1) + 0.8 * lampAt(depthM)
      : 0
    // Up close the lamp would blind the camera and far away it would fail to reach.
    const range = met
      ? clamp((6 + camera.position.distanceToSquared(met.position)) / 34, 0.25, 6)
      : 1
    world.uLampPower.value = damp(world.uLampPower.value, wanted * range, 5, dt)

    for (const wake of world.uWakes.value) wake.w *= Math.exp(-1.1 * dt)

    // Animals exist only while they are near the window.
    const margin = stage.viewHeight * 1.15
    let same = 0
    let count = 0
    for (const stop of STOPS) {
      const y = LAYOUT.y.get(stop.id) ?? 0
      if (Math.abs(y - stage.y) > margin + stop.reach) continue
      count += 1
      if (store.activeIds.includes(stop.id)) same += 1
    }
    if (count !== store.activeIds.length || same !== count) {
      useExploration.setState({
        activeIds: STOPS.filter(
          ({ id, reach }) =>
            Math.abs((LAYOUT.y.get(id) ?? 0) - stage.y) <= margin + reach,
        ).map(({ id }) => id),
      })
    }
  }, -2)

  return null
}
