import { describe, expect, it } from 'vitest'
import {
  biolumWeightAt,
  causticsWeightAt,
  depthEffectWeightsAt,
  refractionWeightAt,
  shadowWeightAt,
  shaftsWeightAt,
} from './underwaterEffects'

describe('depth effect weights', () => {
  it('bounds every weight between 0 and 1', () => {
    for (const depth of [0, 50, 200, 500, 1_000, 4_000, 6_000, 10_935]) {
      for (const value of Object.values(depthEffectWeightsAt(depth))) {
        expect(value).toBeGreaterThanOrEqual(0)
        expect(value).toBeLessThanOrEqual(1)
      }
    }
  })

  it('fades sun caustics out by 1000 m', () => {
    expect(causticsWeightAt(0)).toBe(1)
    expect(causticsWeightAt(200)).toBeGreaterThan(0)
    expect(causticsWeightAt(500)).toBeLessThan(causticsWeightAt(200))
    expect(causticsWeightAt(1_000)).toBe(0)
    expect(causticsWeightAt(10_935)).toBe(0)
  })

  it('fades sun shadows out by 900 m', () => {
    expect(shadowWeightAt(0)).toBeCloseTo(1, 5)
    expect(shadowWeightAt(400)).toBeGreaterThan(0)
    expect(shadowWeightAt(900)).toBe(0)
    expect(shadowWeightAt(4_000)).toBe(0)
  })

  it('keeps light shafts to the upper water', () => {
    expect(shaftsWeightAt(0)).toBe(1)
    expect(shaftsWeightAt(190)).toBe(0)
    expect(shaftsWeightAt(2_000)).toBe(0)
  })

  it('raises bioluminescence emphasis through the twilight zone', () => {
    expect(biolumWeightAt(0)).toBe(0.25)
    expect(biolumWeightAt(1_000)).toBe(1)
    expect(biolumWeightAt(4_000)).toBe(1)
    expect(biolumWeightAt(6_000)).toBe(1)
    expect(biolumWeightAt(10_935)).toBeCloseTo(0.85, 5)
  })

  it('keeps some refraction in dark water', () => {
    expect(refractionWeightAt(0)).toBe(1)
    expect(refractionWeightAt(400)).toBeLessThan(refractionWeightAt(0))
    expect(refractionWeightAt(10_935)).toBeCloseTo(0.35, 5)
  })

  it('matches the individual weights and clamps negative depth', () => {
    for (const depth of [0, 120, 650, 2_500]) {
      expect(depthEffectWeightsAt(depth)).toEqual({
        caustics: causticsWeightAt(depth),
        shadows: shadowWeightAt(depth),
        shafts: shaftsWeightAt(depth),
        biolum: biolumWeightAt(depth),
        refraction: refractionWeightAt(depth),
      })
    }
    expect(causticsWeightAt(-50)).toBe(1)
    expect(shaftsWeightAt(-50)).toBe(1)
  })
})
