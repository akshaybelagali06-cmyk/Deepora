import type { Camera, Object3D, Texture, WebGLRenderer } from 'three'

/**
 * Hands skins and pictures to the graphics card before the first draw. The card builds
 * them in the background, so scrolling does not stop when something comes into view.
 */
export async function prepare(
  gl: WebGLRenderer,
  camera: Camera,
  body: Object3D,
  maps: readonly (Texture | null)[],
): Promise<void> {
  for (const map of maps) if (map) gl.initTexture(map)
  await gl.compileAsync(body, camera)
}
