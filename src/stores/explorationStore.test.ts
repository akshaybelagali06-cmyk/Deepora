import { describe, expect, it } from 'vitest'
import {
  EXPLORATION_STORAGE_KEY,
  partializeExplorationState,
  useExplorationStore,
} from './explorationStore'

describe('explorationStore', () => {
  it('updates depthMeters and currentZoneId from normalized progress', () => {
    const store = useExplorationStore.getState()
    store.setProgress(0)
    expect(useExplorationStore.getState().depthMeters).toBe(0)
    expect(useExplorationStore.getState().currentZoneId).toBe('epipelagic')

    store.setProgress(0.38)
    expect(useExplorationStore.getState().depthMeters).toBeCloseTo(1_000, 6)
    expect(useExplorationStore.getState().currentZoneId).toBe('bathypelagic')

    store.setProgress(1)
    expect(useExplorationStore.getState().depthMeters).toBe(10_935)
    expect(useExplorationStore.getState().currentZoneId).toBe('hadalpelagic')
  })

  it('persists only discoveredCreatureIds and excludes transient scroll progress', () => {
    const store = useExplorationStore.getState()
    store.clearDiscoveries()
    store.setProgress(0.5)
    store.markCreatureDiscovered('giant-squid')
    store.markCreatureDiscovered('giant-squid')

    const current = useExplorationStore.getState()
    expect(current.discoveredCreatureIds).toEqual(['giant-squid'])
    expect(partializeExplorationState(current)).toEqual({
      discoveredCreatureIds: ['giant-squid'],
    })

    const storage = useExplorationStore.persist.getOptions().storage
    expect(storage?.getItem(EXPLORATION_STORAGE_KEY)).toBeTruthy()

    store.clearDiscoveries()
    expect(useExplorationStore.getState().discoveredCreatureIds).toEqual([])
    store.setProgress(0)
  })
})
