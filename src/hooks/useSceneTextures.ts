import { useCallback, useEffect, useState } from 'react'
import {
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  TextureLoader,
} from 'three'
import type { Texture } from 'three'

export interface SceneTextures {
  surfaceNormal: Texture
  causticsTile: Texture
  detailNoise: Texture
  snowAtlas: Texture
}

export type SceneTextureStatus = 'loading' | 'ready' | 'error'

export interface SceneTextureState {
  textures: SceneTextures | null
  status: SceneTextureStatus
  retry: () => void
}

interface TextureLoadOptions {
  repeat: boolean
  mipmaps: boolean
  anisotropy: number
  flipY: boolean
}

const TEXTURE_SOURCES: ReadonlyArray<{ key: keyof SceneTextures; url: string }> = [
  { key: 'surfaceNormal', url: '/textures/water-surface-normal.png' },
  { key: 'causticsTile', url: '/textures/caustics-tile.png' },
  { key: 'detailNoise', url: '/textures/detail-noise.png' },
  { key: 'snowAtlas', url: '/textures/marine-snow-atlas.png' },
]

const TEXTURE_OPTIONS: Record<keyof SceneTextures, TextureLoadOptions> = {
  surfaceNormal: { repeat: true, mipmaps: true, anisotropy: 4, flipY: true },
  causticsTile: { repeat: true, mipmaps: true, anisotropy: 4, flipY: true },
  detailNoise: { repeat: true, mipmaps: true, anisotropy: 2, flipY: true },
  snowAtlas: { repeat: false, mipmaps: false, anisotropy: 1, flipY: false },
}

function configureTexture(texture: Texture, options: TextureLoadOptions): Texture {
  texture.colorSpace = NoColorSpace
  texture.wrapS = options.repeat ? RepeatWrapping : ClampToEdgeWrapping
  texture.wrapT = options.repeat ? RepeatWrapping : ClampToEdgeWrapping
  texture.generateMipmaps = options.mipmaps
  texture.minFilter = options.mipmaps ? LinearMipmapLinearFilter : LinearFilter
  texture.magFilter = LinearFilter
  texture.anisotropy = options.anisotropy
  texture.flipY = options.flipY
  return texture
}

// Loads the project-authored bakes once per attempt and disposes every texture
// on unmount or failure. Cancelled StrictMode loads dispose without touching state.
export function useSceneTextures(): SceneTextureState {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{
    textures: SceneTextures | null
    status: SceneTextureStatus
  }>({
    textures: null,
    status: 'loading',
  })

  const retry = useCallback(() => {
    setState({ textures: null, status: 'loading' })
    setAttempt((current) => current + 1)
  }, [])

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

        const [surfaceNormal, causticsTile, detailNoise, snowAtlas] = loaded
        setState({
          textures: { surfaceNormal, causticsTile, detailNoise, snowAtlas },
          status: 'ready',
        })
      })
      .catch((error: unknown) => {
        created.forEach((texture) => texture.dispose())
        if (!cancelled) {
          console.error('Failed to load project-authored scene textures.', error)
          setState({ textures: null, status: 'error' })
        }
      })

    return () => {
      cancelled = true
      created.forEach((texture) => texture.dispose())
    }
  }, [attempt])

  return {
    textures: state.textures,
    status: state.status,
    retry,
  }
}
