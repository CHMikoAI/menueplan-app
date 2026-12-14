import { describe, expect, it } from 'vitest'
import { REFERENCE_GRAMS_RANGE, REFERENCE_TYPE_ORDER, REFERENCE_TYPES, referenceGrams } from './references'

describe('referenceGrams', () => {
  it('returns the standard without an own value', () => {
    expect(referenceGrams('pasta_hauptgang')).toBe(100)
    expect(referenceGrams('kartoffeln', { reis: 90 })).toBe(250)
  })

  it('returns the own value when there is one', () => {
    expect(referenceGrams('pasta_hauptgang', { pasta_hauptgang: 140 })).toBe(140)
  })

  it('ignores own values that are not positive', () => {
    expect(referenceGrams('reis', { reis: 0 })).toBe(75)
  })
})

describe('REFERENCE_TYPES', () => {
  it('lists the questions in display order, carbohydrates first', () => {
    expect(REFERENCE_TYPE_ORDER).toEqual([
      'pasta_hauptgang',
      'pasta_beilage',
      'reis',
      'kartoffeln',
      'couscous_quinoa',
      'hackfleisch',
      'fleisch',
      'fisch',
    ])
  })

  it('keeps every standard within the stepper range and on its step', () => {
    for (const type of REFERENCE_TYPE_ORDER) {
      const { standardGrams, step } = REFERENCE_TYPES[type]
      expect(standardGrams).toBeGreaterThanOrEqual(REFERENCE_GRAMS_RANGE.min)
      expect(standardGrams).toBeLessThanOrEqual(REFERENCE_GRAMS_RANGE.max)
      expect(standardGrams % step).toBe(0)
    }
  })
})
