import {
  Color,
  Mesh,
  NoColorSpace,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from 'three'
import type { BufferGeometry, ShaderMaterial } from 'three'
import {
  createActorUniforms,
  createCreatureMaterials,
} from '../experience/creatureMaterial'
import { loadModel } from '../experience/models'
import { world } from '../experience/world'
import { MODELS } from '../models/specs'
import { PROPS } from '../models/specs/props'

// Development page: draws one animal from five sides so its body can be judged.
// It is not part of the build.
declare global {
  interface Window {
    draw?: (id: string, pose?: number, flash?: number, day?: number) => Promise<string>
    /** Small picture without background, for lists and the size comparison. */
    thumb?: (id: string) => Promise<string>
  }
}

const canvas = document.querySelector<HTMLCanvasElement>('#view')
if (!canvas) throw new Error('No canvas.')
const SIZE = 480
const VIEWS: readonly (readonly [number, number, number])[] = [
  [0, 0.05, 1],
  [1, 0.05, 0.001],
  [0, 1, 0.001],
  [0.75, 0.35, 0.8],
]
const renderer = new WebGLRenderer({
  canvas,
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
})
renderer.setSize(SIZE * VIEWS.length, SIZE)
const camera = new PerspectiveCamera(30, 1, 0.01, 50)
const scene = new Scene()
const textures = new TextureLoader()

for (const [key, url] of [
  ['uSkinDetail', 'skin-detail.png'],
  ['uCausticsTile', 'caustics-tile.png'],
  ['uDetailNoise', 'detail-noise.png'],
] as const) {
  const texture = await textures.loadAsync(`/textures/${url}`)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.colorSpace = NoColorSpace
  texture.flipY = false
  world[key].value = texture
}

let last: Mesh<BufferGeometry, ShaderMaterial | ShaderMaterial[]> | null = null

window.draw = async (id, pose = 0, flash = 0, day = 0) => {
  if (last) {
    scene.remove(last)
    last.geometry.dispose()
    for (const material of [last.material].flat()) material.dispose()
  }
  const spec = MODELS[id] ?? PROPS[id]
  const { geometry, map, normalMap, roughnessMap } = await loadModel(id, spec)
  const uniforms = createActorUniforms(spec)
  uniforms.uPose.value = pose
  uniforms.uFlash.value.x = flash
  uniforms.uFlash.value.y = 0.35
  uniforms.uFlap.value.y = 1
  const material = createCreatureMaterials(uniforms, {
    posed: Boolean(geometry.getAttribute('aPose')),
    map,
    normalMap,
    roughnessMap,
    clear: spec.clear ?? false,
  })
  // The app applies film response later, in its own pass.
  for (const part of [material].flat()) {
    part.fragmentShader = part.fragmentShader.replace(
      /}\s*$/,
      `vec3 x = gl_FragColor.rgb;
     x = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
     gl_FragColor.rgb = pow(x, vec3(1.0 / 2.2)); }`,
    )
  }
  last = new Mesh(geometry, material)
  scene.add(last)
  geometry.computeBoundingBox()
  const centre = new Vector3()
  const size = new Vector3()
  geometry.boundingBox?.getCenter(centre)
  geometry.boundingBox?.getSize(size)
  const reach = Math.max(size.x, size.y, size.z)

  world.uDay.value.set(day, day * 1.05, day * 1.1)
  world.uExtinction.value.set(0.05, 0.02, 0.015)
  world.uWaterUp.value = new Color(0.02 + day * 0.4, 0.05 + day * 0.7, 0.07 + day * 0.8)
  world.uWaterSide.value = new Color(
    0.01 + day * 0.1,
    0.02 + day * 0.3,
    0.03 + day * 0.4,
  )
  world.uWaterDown.value = new Color(0.002, 0.005, 0.01)
  world.uLampPower.value = 1.1

  renderer.setScissorTest(true)
  renderer.setClearColor(
    new Color(0.004 + day * 0.02, 0.012 + day * 0.1, 0.02 + day * 0.15),
  )
  VIEWS.forEach((view, index) => {
    camera.position
      .set(...view)
      .normalize()
      .multiplyScalar(reach * 2.15)
      .add(centre)
    camera.lookAt(centre)
    world.uLampPosition.value
      .copy(camera.position)
      .add(
        new Vector3(-0.5, 0.7, 0)
          .applyQuaternion(camera.quaternion)
          .multiplyScalar(reach),
      )
    // The lamp law is tuned for metres of distance, so keep its strength steady.
    world.uLampPower.value = (1.1 * (6 + (reach * 2.15) ** 2)) / 42
    world.uLampDirection.value.copy(centre).sub(world.uLampPosition.value).normalize()
    renderer.setViewport(index * SIZE, 0, SIZE, SIZE)
    renderer.setScissor(index * SIZE, 0, SIZE, SIZE)
    renderer.render(scene, camera)
  })
  const triangles = (geometry.getIndex()?.count ?? 0) / 3
  return `${id}: ${triangles} triangles, ${size
    .toArray()
    .map((n) => n.toFixed(2))
    .join(' x ')}`
}

const THUMB = 480
window.thumb = async (id) => {
  await window.draw?.(id, 0, 0, 0.45)
  if (!last) throw new Error('Nothing to draw.')
  const box = last.geometry.boundingBox
  const centre = box?.getCenter(new Vector3()) ?? new Vector3()
  const reach = box?.getSize(new Vector3()).length() ?? 1
  camera.position
    .set(0.3, 0.16, 1)
    .normalize()
    .multiplyScalar(reach * 2)
    .add(centre)
  camera.lookAt(centre)
  world.uLampPosition.value
    .copy(camera.position)
    .add(new Vector3(-0.4 * reach, 0.6 * reach, 0))
  world.uLampPower.value = (1.3 * (6 + (reach * 2) ** 2)) / 42
  world.uLampDirection.value.copy(centre).sub(world.uLampPosition.value).normalize()
  renderer.setClearColor(new Color(0, 0, 0), 0)
  renderer.clear()
  renderer.setScissorTest(false)
  renderer.setSize(SIZE * 2, SIZE * 2)
  renderer.setViewport(0, 0, SIZE * 2, SIZE * 2)
  renderer.clear()
  renderer.render(scene, camera)

  // Cut to the edges of the animal, so its length fills the picture.
  const full = document.createElement('canvas')
  full.width = full.height = SIZE * 2
  const pen = full.getContext('2d', { willReadFrequently: true })
  if (!pen) throw new Error('No drawing surface.')
  pen.drawImage(canvas, 0, 0)
  const { data } = pen.getImageData(0, 0, full.width, full.height)
  let [left, top, right, bottom] = [full.width, full.height, 0, 0]
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 24) continue
    const x = (i / 4) % full.width
    const y = Math.floor(i / 4 / full.width)
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  const [w, h] = [right - left + 1, bottom - top + 1]
  const scale = Math.min(THUMB / Math.max(w, h), 1)
  const small = document.createElement('canvas')
  small.width = Math.max(1, Math.round(w * scale))
  small.height = Math.max(1, Math.round(h * scale))
  small
    .getContext('2d')
    ?.drawImage(full, left, top, w, h, 0, 0, small.width, small.height)
  renderer.setSize(SIZE * VIEWS.length, SIZE)
  return small.toDataURL('image/webp', 0.82)
}
