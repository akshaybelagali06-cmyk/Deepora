import { BufferAttribute, BufferGeometry, NoColorSpace, SRGBColorSpace } from 'three'
import type { Mesh, MeshStandardMaterial, Texture, TypedArray } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { DRESSES } from '../models/dress'
import type { ModelSpec } from '../models/types'

export interface LoadedModel {
  geometry: BufferGeometry
  map: Texture | null
  normalMap: Texture | null
  roughnessMap: Texture | null
}

interface ShapeMessage {
  id: string
  error?: string
  attributes: { name: string; array: TypedArray; itemSize: number }[]
  index: Uint32Array<ArrayBuffer> | undefined
  groups: BufferGeometry['groups']
}

type Waiting = {
  resolve: (geometry: BufferGeometry) => void
  reject: (e: Error) => void
}

const waiting = new Map<string, Waiting[]>()
let worker: Worker | null = null

function shapeInWorker(id: string, detail: number): Promise<BufferGeometry> {
  worker ??= createWorker()
  const line = waiting.get(id)
  return new Promise((resolve, reject) => {
    if (line) line.push({ resolve, reject })
    else {
      waiting.set(id, [{ resolve, reject }])
      worker?.postMessage({ id, detail })
    }
  })
}

function createWorker(): Worker {
  const next = new Worker(new URL('../models/shape.worker.ts', import.meta.url), {
    type: 'module',
  })
  next.onmessage = ({ data }: MessageEvent<ShapeMessage>) => {
    const line = waiting.get(data.id) ?? []
    waiting.delete(data.id)
    for (const { resolve, reject } of line) {
      if (data.error) reject(new Error(data.error))
      else resolve(toGeometry(data))
    }
  }
  next.onerror = (event) => {
    const error = new Error(event.message || 'The shape worker stopped.')
    for (const line of waiting.values()) line.forEach(({ reject }) => reject(error))
    waiting.clear()
    worker = null
  }
  return next
}

function toGeometry({ attributes, index, groups }: ShapeMessage): BufferGeometry {
  const geometry = new BufferGeometry()
  for (const { name, array, itemSize } of attributes) {
    geometry.setAttribute(name, new BufferAttribute(array, itemSize))
  }
  if (index) geometry.setIndex(new BufferAttribute(index, 1))
  geometry.groups = groups
  geometry.computeBoundingSphere()
  return geometry
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)

async function readFile(spec: ModelSpec, url: string): Promise<LoadedModel> {
  const { scene } = await loader.loadAsync(url)
  scene.updateMatrixWorld(true)
  let source: Mesh | null = null
  scene.traverse((object) => {
    if ('isMesh' in object) source ??= object as Mesh
  })
  if (!source) throw new Error(`${url} holds no mesh.`)
  const mesh = source as Mesh
  const material = mesh.material as MeshStandardMaterial
  const map = material.map ?? null
  if (map) map.colorSpace = SRGBColorSpace
  // Only models that ask for skin maps pay for reading their normal and roughness.
  const normalMap = spec.skinMaps ? (material.normalMap ?? null) : null
  const roughnessMap = spec.skinMaps ? (material.roughnessMap ?? null) : null
  if (normalMap) normalMap.colorSpace = NoColorSpace
  if (roughnessMap) roughnessMap.colorSpace = NoColorSpace

  // Quantised numbers become plain floats, so every animal shares one shader.
  const packed = mesh.geometry
  const plain = new BufferGeometry()
  for (const name of ['position', 'normal', 'uv']) {
    const from = packed.getAttribute(name)
    const count = packed.getAttribute('position').count
    const size = name === 'uv' ? 2 : 3
    const array = new Float32Array(count * size)
    if (from) {
      for (let i = 0; i < count; i += 1) {
        array[i * size] = from.getX(i)
        array[i * size + 1] = from.getY(i)
        if (size === 3) array[i * size + 2] = from.getZ(i)
      }
    }
    plain.setAttribute(name, new BufferAttribute(array, size))
  }
  plain.setIndex(packed.getIndex())
  plain.applyMatrix4(mesh.matrixWorld)
  packed.dispose()
  const geometry = DRESSES[spec.dress ?? 'plain'](plain)
  geometry.computeBoundingSphere()
  return { geometry, map, normalMap, roughnessMap }
}

/** Loads one animal. The caller owns the result and must dispose it. */
export async function loadModel(id: string, spec: ModelSpec): Promise<LoadedModel> {
  if (spec.file) return readFile(spec, spec.file)
  // Hundreds of small bodies need fewer triangles each.
  const detail = spec.school ? 0.55 : 1
  return {
    geometry: await shapeInWorker(id, detail),
    map: null,
    normalMap: null,
    roughnessMap: null,
  }
}
