import { describe, expect, it } from 'vitest'
import manifest from '../../assets/manifest.json'
import { depthToScroll, scrollToDepth } from '../lib/depth'
import { LAYOUT, STOPS } from '../lib/descent'
import { SHAPES, buildShape } from '../models/shapes'
import { MODELS } from '../models/specs'
import { PROPS } from '../models/specs/props'
import { CREATURES } from './creatures'
import { MILESTONES } from './milestones'
import { PLACES } from './places'
import { VOICES } from './voices'
import { DISPLAY_MAX_DEPTH_M } from './zones'

const FILES = new Set(
  Object.keys(import.meta.glob('/public/**/*.{glb,webp,mp3,wav}', { query: '?url' })),
)
const published = (url: string) => FILES.has(`/public${url}`)
const REQUIRED_POINTS = 2

describe('animals', () => {
  it('has at least 90, and no two alike', () => {
    expect(CREATURES.length).toBeGreaterThanOrEqual(90)
    for (const key of ['id', 'name', 'scientificName'] as const) {
      const values = CREATURES.map((creature) => creature[key])
      const twice = values.filter((value, i) => values.indexOf(value) !== i)
      expect(
        twice.filter((value) => value !== 'Unnamed species'),
        key,
      ).toEqual([])
    }
  })

  it.each(CREATURES.map((creature) => [creature.id, creature] as const))(
    '%s has facts, sources and a body',
    (id, creature) => {
      for (const url of [
        creature.sourceUrl,
        creature.behaviourSource,
        creature.extraSourceUrl,
      ]) {
        if (url) expect(new URL(url).protocol).toMatch(/^https?:$/)
      }
      for (const text of [creature.fact, creature.sourceName, creature.behaviour]) {
        expect(text.trim()).not.toBe('')
      }
      if (creature.behaviourSource === null) {
        expect(creature.behaviour).toMatch(/not|no one|relative/i)
      }
      expect(creature.depthM).toBeGreaterThanOrEqual(0)
      expect(creature.depthM).toBeLessThanOrEqual(DISPLAY_MAX_DEPTH_M)
      if (creature.depthMinM !== null)
        expect(creature.depthM).toBeGreaterThanOrEqual(creature.depthMinM)
      if (creature.depthMaxM !== null)
        expect(creature.depthM).toBeLessThanOrEqual(creature.depthMaxM)

      const spec = MODELS[creature.model]
      expect(spec, creature.model).toBeDefined()
      if (spec.file) {
        expect(published(spec.file), spec.file).toBe(true)
        if (creature.model === 'dugong') {
          expect(creature.modelLicence).toBe(
            'AI-generated with Miora from a Gemini image. Output owned by the user under the Miora service agreement.',
          )
        } else expect(creature.modelLicence).toMatch(/CC BY 4\.0|CC0/)
      } else expect(SHAPES[creature.model]).toBeDefined()
      expect(published(`/thumbs/${id}.webp`)).toBe(true)

      const keys = creature.points.map(({ key }) => key)
      expect(keys.length).toBeGreaterThanOrEqual(REQUIRED_POINTS)
      expect([...keys].sort()).toEqual(Object.keys(spec.points).sort())
      expect(spec.special.length).toBeGreaterThan(0)
    },
  )
})

describe('the descent', () => {
  it('meets something every screen or two', () => {
    const y = STOPS.map(({ id }) => LAYOUT.y.get(id) ?? 0)
    for (let i = 1; i < y.length; i += 1) expect(y[i] - y[i - 1]).toBeLessThan(12)
  })

  it('shows every stop at its own depth, both ways', () => {
    for (const { id, depthM } of STOPS) {
      const progress = (LAYOUT.y.get(id) ?? 0) / LAYOUT.length
      expect(scrollToDepth(progress, LAYOUT.knots)).toBeCloseTo(depthM, 3)
      expect(
        scrollToDepth(depthToScroll(depthM, LAYOUT.knots), LAYOUT.knots),
      ).toBeCloseTo(depthM, 3)
    }
  })

  it('never goes back up', () => {
    let last = -1
    for (let i = 0; i <= 2_000; i += 1) {
      const depth = scrollToDepth(i / 2_000, LAYOUT.knots)
      expect(depth).toBeGreaterThanOrEqual(last)
      last = depth
    }
    expect(last).toBe(DISPLAY_MAX_DEPTH_M)
  })
})

describe('places, stories and sounds', () => {
  it('belong to a stop and use models that exist', () => {
    const ids = new Set(STOPS.map(({ id }) => id))
    for (const [id, { ground, props = [] }] of Object.entries(PLACES)) {
      expect(ids.has(id), id).toBe(true)
      if (ground) expect(SHAPES[ground.shape]).toBeDefined()
      for (const { model } of props) {
        const spec = PROPS[model] ?? MODELS[model]
        expect(spec, model).toBeDefined()
        expect(spec.file ? published(spec.file) : model in SHAPES, model).toBe(true)
      }
    }
    for (const { id, sourceUrl } of MILESTONES) {
      expect(PLACES[id], id).toBeDefined()
      expect(new URL(sourceUrl).protocol).toBe('https:')
    }
    for (const [id, { file }] of Object.entries(VOICES)) {
      expect(ids.has(id), id).toBe(true)
      expect(published(file), file).toBe(true)
    }
  })
})

describe('shapes made in code', () => {
  it.each(Object.keys(SHAPES))('%s is whole', (id) => {
    const geometry = buildShape(id, 0.3)
    const { array } = geometry.getAttribute('position')
    expect(array.length).toBeGreaterThan(100)
    expect(array.every(Number.isFinite)).toBe(true)
    expect(geometry.getAttribute('normal').array.every(Number.isFinite)).toBe(true)
  })
})

describe('licences', () => {
  it('has an entry with a source and a licence for every published file', () => {
    for (const { path, source, license } of manifest.assets) {
      expect(source, path).not.toBe('')
      expect(license, path).not.toMatch(/\b(?:NC|ND)\b|unknown/i)
    }
    const covered = manifest.assets.map(({ path }) => path.replace('public', ''))
    const files = Object.keys(import.meta.glob('/public/**/*', { query: '?url' }))
    const missing = files.filter((file) => {
      const url = file.replace('/public', '')
      return !covered.some((path) =>
        path.endsWith('/') ? url.startsWith(path) : url === path,
      )
    })
    expect(files.length).toBeGreaterThan(100)
    expect(missing).toEqual([])
  })
})
