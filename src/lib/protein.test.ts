import { describe, expect, it } from 'vitest'
import { DEFAULT_PROTEIN_TARGET_G, dailyProteinTarget, parseBodyWeight, stepProteinTarget } from './protein'

describe('dailyProteinTarget', () => {
  it('uses 80 g as long as no body weight is entered', () => {
    expect(dailyProteinTarget({ body_weight_kg: null, activity_level: 'normal', protein_target_g: null })).toEqual({
      grams: DEFAULT_PROTEIN_TARGET_G,
      source: 'default',
      computedGrams: 80,
    })
  })

  it('computes 1 g per kg for «Normal» and 1.6 g per kg for «Sport»', () => {
    expect(dailyProteinTarget({ body_weight_kg: 78, activity_level: 'normal', protein_target_g: null })).toEqual({
      grams: 78,
      source: 'body_weight',
      computedGrams: 78,
    })
    // 78 × 1.6 = 124.8
    expect(dailyProteinTarget({ body_weight_kg: 78, activity_level: 'sport', protein_target_g: null }).grams).toBe(125)
  })

  it('keeps the own value and still reports the computed one', () => {
    expect(dailyProteinTarget({ body_weight_kg: 78, activity_level: 'sport', protein_target_g: 140 })).toEqual({
      grams: 140,
      source: 'own',
      computedGrams: 125,
    })
  })

  it('stays within the limits of the own value', () => {
    expect(dailyProteinTarget({ body_weight_kg: 250, activity_level: 'sport', protein_target_g: null }).grams).toBe(300)
  })
})

describe('parseBodyWeight', () => {
  it('reads whole and decimal kilograms', () => {
    expect(parseBodyWeight('78')).toEqual({ valid: true, kg: 78 })
    expect(parseBodyWeight(' 78 ')).toEqual({ valid: true, kg: 78 })
    expect(parseBodyWeight('78.6')).toEqual({ valid: true, kg: 79 })
    expect(parseBodyWeight('78,4')).toEqual({ valid: true, kg: 78 })
  })

  it('treats an empty field as no weight', () => {
    expect(parseBodyWeight('')).toEqual({ valid: true, kg: null })
    expect(parseBodyWeight('   ')).toEqual({ valid: true, kg: null })
  })

  it('rejects text and values outside 30 to 250 kg', () => {
    expect(parseBodyWeight('achtzig')).toEqual({ valid: false })
    expect(parseBodyWeight('-70')).toEqual({ valid: false })
    expect(parseBodyWeight('29')).toEqual({ valid: false })
    expect(parseBodyWeight('251')).toEqual({ valid: false })
  })
})

describe('stepProteinTarget', () => {
  it('moves to the next multiple of 5', () => {
    expect(stepProteinTarget(78, 'up')).toBe(80)
    expect(stepProteinTarget(78, 'down')).toBe(75)
    expect(stepProteinTarget(80, 'up')).toBe(85)
    expect(stepProteinTarget(80, 'down')).toBe(75)
  })

  it('stays within 20 to 300 g', () => {
    expect(stepProteinTarget(20, 'down')).toBe(20)
    expect(stepProteinTarget(300, 'up')).toBe(300)
  })
})
