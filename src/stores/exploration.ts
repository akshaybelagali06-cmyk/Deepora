import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { PersistStorage, StorageValue } from 'zustand/middleware'
import type { ZoneId } from '../types/zone'

export type Panel = 'zones' | 'search' | 'logbook' | null

interface ExplorationState {
  /** Normalised scroll, written only by ScrollTrigger. Read it with getState(). */
  progress: number
  /** Animals and milestones close enough to exist in the scene. */
  activeIds: readonly string[]
  focusId: string | null
  /** Body point the visitor opened on the focused animal. */
  pointKey: string | null
  zoneId: ZoneId
  lampOn: boolean
  soundOn: boolean
  panel: Panel
  discovered: readonly string[]
  meet: (id: string) => void
  leave: () => void
  openPoint: (key: string | null) => void
  setPanel: (panel: Panel) => void
  toggleLamp: () => void
  toggleSound: () => void
  clearLogbook: () => void
}

type Saved = Pick<ExplorationState, 'discovered'>

// Private windows and full disks make localStorage throw. The logbook then simply
// lasts for this visit.
let memory: StorageValue<Saved> | null = null
const safeStorage: PersistStorage<Saved> = {
  getItem: (name) => {
    try {
      const raw = localStorage.getItem(name)
      const value = raw ? (JSON.parse(raw) as StorageValue<Saved>) : null
      return Array.isArray(value?.state?.discovered) ? value : null
    } catch {
      return memory
    }
  },
  setItem: (name, value) => {
    memory = value
    try {
      localStorage.setItem(name, JSON.stringify(value))
    } catch {
      // Kept in memory above.
    }
  },
  removeItem: (name) => {
    memory = null
    try {
      localStorage.removeItem(name)
    } catch {
      // Nothing was stored.
    }
  },
}

export const useExploration = create<ExplorationState>()(
  persist(
    (set) => ({
      progress: 0,
      activeIds: [],
      focusId: null,
      pointKey: null,
      zoneId: 'sunlight',
      lampOn: true,
      soundOn: false,
      panel: null,
      discovered: [],
      meet: (id) =>
        set((state) => ({
          focusId: id,
          pointKey: null,
          panel: null,
          discovered: state.discovered.includes(id)
            ? state.discovered
            : [...state.discovered, id],
        })),
      leave: () => set({ focusId: null, pointKey: null }),
      openPoint: (pointKey) => set({ pointKey }),
      setPanel: (panel) => set({ panel }),
      toggleLamp: () => set((state) => ({ lampOn: !state.lampOn })),
      toggleSound: () => set((state) => ({ soundOn: !state.soundOn })),
      clearLogbook: () => set({ discovered: [] }),
    }),
    {
      name: 'deepora-logbook',
      storage: safeStorage,
      partialize: ({ discovered }) => ({ discovered }),
    },
  ),
)
