import { Color, DoubleSide, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'
import type { Texture } from 'three'
import { BLUE_LIGHT } from '../models/palette'
import type { ModelSpec } from '../models/types'
import { CREATURE_FRAGMENT_SHADER, CREATURE_VERTEX_SHADER } from './creatureShaders'
import { world } from './world'

const DEFAULT_SKIN = [5, 0.012, 0.35, 0.5] as const

/** Uniforms an actor writes to every frame. */
export function createActorUniforms(spec: ModelSpec) {
  const { motion, glow, pivots } = spec
  const skin = spec.skin ?? DEFAULT_SKIN
  return {
    uPose: { value: 0 },
    uWave: { value: new Vector4(0, motion.swim?.[1] ?? 0, 0, 0) },
    uWaveUp: { value: motion.vertical ? 1 : 0 },
    uFlap: { value: new Vector3(motion.flap?.[0] ?? 0, 0, motion.flap?.[2] ?? 0) },
    uSway: { value: new Vector3(motion.sway?.[0] ?? 0, 0, motion.sway?.[2] ?? 4) },
    uPulse: { value: new Vector2(0, motion.pulse?.[1] ?? 0) },
    uPulseAlongX: { value: motion.pulseAlongX ? 1 : 0 },
    uBend: { value: 0 },
    uDrag: { value: new Vector3() },
    uPartPivot: {
      value: [
        new Vector3(...(pivots?.[0] ?? [0, 0, 0])),
        new Vector3(...(pivots?.[1] ?? [0, 0, 0])),
      ],
    },
    uPartTurn: { value: [new Vector3(), new Vector3()] },
    uPartShift: { value: [new Vector3(), new Vector3()] },
    uPartHide: { value: [0, 0] },
    uSkin: { value: new Vector4(...skin) },
    uTint: { value: new Color(...(spec.tint ?? [1, 1, 1])) },
    uFlash: { value: new Vector4(0, 0, glow?.waves ?? 1, glow?.width ?? 0.45) },
    uFlashColor: { value: new Color(...(glow?.color ?? BLUE_LIGHT)) },
    uGlow: { value: glow?.base ?? 0 },
    uFade: { value: 1 },
  }
}

export type ActorUniforms = ReturnType<typeof createActorUniforms>

interface MaterialOptions {
  posed: boolean
  map: Texture | null
  normalMap?: Texture | null
  roughnessMap?: Texture | null
  clear: boolean
}

/** One material, or a solid and a see-through one that share every uniform. */
export function createCreatureMaterials(
  uniforms: ActorUniforms,
  options: MaterialOptions,
): ShaderMaterial | ShaderMaterial[] {
  const solid = createMaterial(uniforms, { ...options, clear: false })
  return options.clear ? [solid, createMaterial(uniforms, options)] : solid
}

function createMaterial(
  uniforms: ActorUniforms,
  options: MaterialOptions,
): ShaderMaterial {
  const defines: Record<string, string> = {}
  if (options.posed) defines.HAS_POSE = ''
  if (options.map) defines.HAS_MAP = ''
  if (options.map && options.normalMap && options.roughnessMap) defines.DUGONG_SKIN = ''
  if (options.clear) defines.CLEAR_BODY = ''
  return new ShaderMaterial({
    defines,
    uniforms: {
      ...world,
      ...uniforms,
      uMap: { value: options.map },
      uNormalMap: { value: options.normalMap ?? null },
      uRoughnessMap: { value: options.roughnessMap ?? null },
    },
    vertexShader: CREATURE_VERTEX_SHADER,
    fragmentShader: CREATURE_FRAGMENT_SHADER,
    side: DoubleSide,
    transparent: options.clear,
    // Far side first, then near side, or clear bodies show stripes.
    forceSinglePass: !options.clear,
    depthWrite: !options.clear,
    premultipliedAlpha: true,
    toneMapped: false,
  })
}
