import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { clampProgress, depthToZone, scrollToDepth } from '../lib/depth'
import type { ZoneId } from '../types/zone'

export interface ExplorationState {
  progress: number
  depthMeters: number
  currentZoneId: ZoneId
  discoveredCreatureIds: readonly string[]
  setProgress: (progress: number) => void
  markCreatureDiscovered: (creatureId: string) => void
  clearDiscoveries: () => void
}

export const EXPLORATION_STORAGE_KEY = 'deepora-exploration'

export interface PersistedExplorationState {
  discoveredCreatureIds: readonly string[]
}

export function partializeExplorationState(
  state: ExplorationState,
): PersistedExplorationState {
  return {
    discoveredCreatureIds: state.discoveredCreatureIds,
  }
}

function createSafeStorage(): StateStorage {
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    return window.localStorage
  }

  const memory = new Map<string, string>()
  return {
    getItem: (name) => memory.get(name) ?? null,
    setItem: (name, value) => {
      memory.set(name, value)
    },
    removeItem: (name) => {
      memory.delete(name)
    },
  }
}

export const useExplorationStore = create<ExplorationState>()(
  persist(
    (set, get) => ({
      progress: 0,
      depthMeters: 0,
      currentZoneId: 'epipelagic',
      discoveredCreatureIds: [],
      setProgress: (nextProgress: number) => {
        const progress = clampProgress(nextProgress)
        if (
          Math.abs(progress - get().progress) < 1e-7 &&
          progress !== 0 &&
          progress !== 1
        ) {
          return
        }
        const depthMeters = scrollToDepth(progress)
        const currentZoneId = depthToZone(depthMeters).id
        set({ progress, depthMeters, currentZoneId })
      },
      markCreatureDiscovered: (creatureId: string) => {
        const existing = get().discoveredCreatureIds
        if (existing.includes(creatureId)) {
          return
        }
        set({ discoveredCreatureIds: [...existing, creatureId] })
      },
      clearDiscoveries: () => {
        set({ discoveredCreatureIds: [] })
      },
    }),
    {
      name: EXPLORATION_STORAGE_KEY,
      storage: createJSONStorage(createSafeStorage),
      // Persist only creature discoveries; scroll progress and depth stay transient.
      partialize: partializeExplorationState,
    },
  ),
)
