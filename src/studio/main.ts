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

// Development page: draws one animal from five sides so its body can be judged.
// It is not part of the build.
declare global {
  interface Window {
    draw?: (id: string, pose?: number, flash?: number, day?: number) => Promise<string>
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
  const spec = MODELS[id]
  const { geometry, map } = await loadModel(id, spec)
  const uniforms = createActorUniforms(spec)
  uniforms.uPose.value = pose
  uniforms.uFlash.value.x = flash
  uniforms.uFlash.value.y = 0.35
  uniforms.uFlap.value.y = 1
  const material = createCreatureMaterials(uniforms, {
    posed: Boolean(geometry.getAttribute('aPose')),
    map,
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
