import { Color } from 'three'

export type SceneColorToken =
  | '--color-ocean-ink'
  | '--color-depth-surface'
  | '--color-depth-200m'
  | '--color-depth-1000m'
  | '--color-depth-4000m'
  | '--color-depth-6000m'
  | '--color-depth-10935m'
  | '--color-text-primary'
  | '--color-text-muted'

export function readTokenValue(token: SceneColorToken): string {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(token)
    .trim()

  if (value.length === 0) {
    throw new Error(`Design token ${token} is not available at runtime.`)
  }

  return value
}

export function createTokenColor(token: SceneColorToken): Color {
  return new Color().setStyle(readTokenValue(token))
}
