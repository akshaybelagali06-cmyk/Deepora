import { MeshBuilder } from './kit'
import { vampireSquid } from './build/cephalopods'

/** `pose` runs from 0 (relaxed) to 1 (the special pose). */
export type Shape = (b: MeshBuilder, pose: number) => void

/** Shapes made in code, by model id. Only the geometry worker loads this file. */
export const SHAPES: Readonly<Record<string, Shape>> = {
  'vampire-squid': vampireSquid,
}

/** Shapes with a second pose to blend to. */
export const POSED: ReadonlySet<string> = new Set(['vampire-squid'])

export function buildShape(id: string) {
  const shape = SHAPES[id]
  if (!shape) throw new Error(`There is no shape called ${id}.`)
  const builder = new MeshBuilder()
  shape(builder, 0)
  if (!POSED.has(id)) return builder.finish()
  const posed = new MeshBuilder()
  shape(posed, 1)
  return builder.finish(posed)
}
