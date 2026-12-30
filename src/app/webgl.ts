/** True when this browser can open a WebGL 2 context. */
export function supportsWebGL(): boolean {
  const context = document.createElement('canvas').getContext('webgl2')
  // Free the test context at once: browsers allow only a few.
  context?.getExtension('WEBGL_lose_context')?.loseContext()
  return context !== null
}
