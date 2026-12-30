/** Camera set-up shared by the canvas, the camera rig and the page height. */
export const CAMERA_FOV = 50
export const CAMERA_NEAR = 0.06
export const CAMERA_FAR = 700

/** Tall screens step back, so an animal still fits between the edges. */
export function cameraDistance(aspect: number): number {
  return aspect >= 1 ? 6 : 6 + (1 - Math.max(aspect, 0.45)) * 5
}

/** World height seen at the plane the animals swim in. */
export function viewHeight(aspect: number): number {
  return 2 * cameraDistance(aspect) * Math.tan((CAMERA_FOV * Math.PI) / 360)
}
