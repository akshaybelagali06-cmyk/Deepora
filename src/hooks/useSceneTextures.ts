import { useEffect, useState } from 'react'
import {
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three'
import type { Texture } from 'three'

export interface SceneTextures {
  surfaceNormal: Texture
  causticsTile: Texture
  detailNoise: Texture
  snowAtlas: Texture
  skinDetail: Texture
  rockColor: Texture
  rockRelief: Texture
  mudColor: Texture
  mudRelief: Texture
}

interface TextureLoadOptions {
  repeat: boolean
  mipmaps: boolean
  anisotropy: number
  flipY: boolean
  color?: boolean
}

const TEXTURE_SOURCES: ReadonlyArray<{ key: keyof SceneTextures; url: string }> = [
  { key: 'surfaceNormal', url: '/textures/water-surface-normal.png' },
  { key: 'causticsTile', url: '/textures/caustics-tile.png' },
  { key: 'detailNoise', url: '/textures/detail-noise.png' },
  { key: 'snowAtlas', url: '/textures/marine-snow-atlas.png' },
  { key: 'skinDetail', url: '/textures/skin-detail.png' },
  { key: 'rockColor', url: '/textures/rock-color.webp' },
  { key: 'rockRelief', url: '/textures/rock-nr.webp' },
  { key: 'mudColor', url: '/textures/mud-color.webp' },
  { key: 'mudRelief', url: '/textures/mud-nr.webp' },
]

const TEXTURE_OPTIONS: Record<keyof SceneTextures, TextureLoadOptions> = {
  surfaceNormal: { repeat: true, mipmaps: true, anisotropy: 4, flipY: true },
  causticsTile: { repeat: true, mipmaps: true, anisotropy: 4, flipY: true },
  detailNoise: { repeat: true, mipmaps: true, anisotropy: 2, flipY: true },
  snowAtlas: { repeat: false, mipmaps: false, anisotropy: 1, flipY: false },
  skinDetail: { repeat: true, mipmaps: true, anisotropy: 4, flipY: false },
  rockColor: { repeat: true, mipmaps: true, anisotropy: 4, flipY: false, color: true },
  rockRelief: { repeat: true, mipmaps: true, anisotropy: 4, flipY: false },
  mudColor: { repeat: true, mipmaps: true, anisotropy: 4, flipY: false, color: true },
  mudRelief: { repeat: true, mipmaps: true, anisotropy: 4, flipY: false },
}

function configureTexture(texture: Texture, options: TextureLoadOptions): Texture {
  texture.colorSpace = options.color ? SRGBColorSpace : NoColorSpace
  texture.wrapS = options.repeat ? RepeatWrapping : ClampToEdgeWrapping
  texture.wrapT = options.repeat ? RepeatWrapping : ClampToEdgeWrapping
  texture.generateMipmaps = options.mipmaps
  texture.minFilter = options.mipmaps ? LinearMipmapLinearFilter : LinearFilter
  texture.magFilter = LinearFilter
  texture.anisotropy = options.anisotropy
  texture.flipY = options.flipY
  return texture
}

// Loads the project-authored bakes once per mount and disposes every texture
// when the scene unmounts. State stays null if the component unmounts mid-load.
export function useSceneTextures(): SceneTextures | null {
  const [textures, setTextures] = useState<SceneTextures | null>(null)
  const [failure, setFailure] = useState<Error | null>(null)

  useEffect(() => {
    let cancelled = false
    const loader = new TextureLoader()
    const created: Texture[] = []

    const loadTexture = async (
      key: keyof SceneTextures,
      url: string,
    ): Promise<Texture> => {
      const texture = await loader.loadAsync(url)
      created.push(texture)
      return configureTexture(texture, TEXTURE_OPTIONS[key])
    }

    Promise.all(TEXTURE_SOURCES.map(({ key, url }) => loadTexture(key, url)))
      .then((loaded) => {
        if (cancelled) {
          loaded.forEach((texture) => texture.dispose())
          return
        }

        setTextures(
          Object.fromEntries(
            TEXTURE_SOURCES.map(({ key }, index) => [key, loaded[index]]),
          ) as unknown as SceneTextures,
        )
      })
      .catch((error: unknown) => {
        // Rethrow while rendering, so the page can switch to the 2D version.
        if (!cancelled) {
          setFailure(
            error instanceof Error ? error : new Error('Textures did not load.'),
          )
        }
      })

    return () => {
      cancelled = true
      created.forEach((texture) => texture.dispose())
    }
  }, [])

  if (failure) {
    throw failure
  }

  return textures
}
