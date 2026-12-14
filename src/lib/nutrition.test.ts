import { describe, expect, it } from 'vitest'
import {
  dailyShare,
  formatGrams,
  nutritionPerPortion,
  roundNutrition,
  roundPortionGrams,
  toGrams,
  type NutritionFacts,
} from './nutrition'
import { scaleLines } from './scaling'
import type { ReferenceType, Unit } from './types'

function facts(partial: Partial<NutritionFacts>): NutritionFacts {
  return {
    grams_per_piece: null,
    kcal_per_100g: 0,
    kj_per_100g: 0,
    protein_per_100g: 0,
    carbs_per_100g: 0,
    sugar_per_100g: 0,
    fat_per_100g: 0,
    saturated_fat_per_100g: 0,
    fiber_per_100g: 0,
    salt_per_100g: 0,
    ...partial,
  }
}

describe('toGrams', () => {
  it('converts units to grams', () => {
    expect(toGrams({ amount: 200, unit: 'g' }, null)).toBe(200)
    expect(toGrams({ amount: 250, unit: 'ml' }, null)).toBe(250)
    expect(toGrams({ amount: 2, unit: 'el' }, null)).toBe(30)
    expect(toGrams({ amount: 1, unit: 'tl' }, null)).toBe(5)
    expect(toGrams({ amount: 4, unit: 'stk' }, 55)).toBe(220)
    expect(toGrams({ amount: 1, unit: 'stk' }, null)).toBeNull()
  })
})

describe('nutritionPerPortion', () => {
  it('sums all nutrients of all lines and divides by the portions', () => {
    const result = nutritionPerPortion(
      [
        {
          scaled: { amount: 200, unit: 'g' },
          ingredient: facts({ kcal_per_100g: 100, kj_per_100g: 420, protein_per_100g: 20, salt_per_100g: 0.5 }),
        },
        {
          scaled: { amount: 1, unit: 'el' },
          ingredient: facts({ kcal_per_100g: 900, kj_per_100g: 3700, fat_per_100g: 100, saturated_fat_per_100g: 12 }),
        },
        {
          scaled: { amount: 2, unit: 'stk' },
          ingredient: facts({ grams_per_piece: 50, carbs_per_100g: 10, sugar_per_100g: 4, fiber_per_100g: 2 }),
        },
      ],
      2,
    )
    expect(result.incomplete).toBe(false)
    // (200 g + 15 g + 100 g) / 2 portions
    expect(result.gramsPerPortion).toBeCloseTo(157.5)
    const v = result.perPortion
    expect(v.kcal).toBeCloseTo((200 + 135) / 2)
    expect(v.kj).toBeCloseTo((840 + 555) / 2)
    expect(v.protein).toBeCloseTo(20)
    expect(v.fat).toBeCloseTo(7.5)
    expect(v.saturatedFat).toBeCloseTo(0.9)
    expect(v.carbs).toBeCloseTo(5)
    expect(v.sugar).toBeCloseTo(2)
    expect(v.fiber).toBeCloseTo(1)
    expect(v.salt).toBeCloseTo(0.5)
  })

  it('counts lines by nutrition source', () => {
    const result = nutritionPerPortion(
      [
        { scaled: { amount: 100, unit: 'g' }, ingredient: facts({ nutrition_source: 'blv' }) },
        { scaled: { amount: 100, unit: 'g' }, ingredient: facts({ nutrition_source: 'blv' }) },
        { scaled: { amount: 1, unit: 'tl' }, ingredient: facts({ nutrition_source: 'schaetzung' }) },
      ],
      1,
    )
    expect(result.sources).toEqual({ blv: 2, estimated: 1 })
  })

  it('flags pieces without a weight as incomplete', () => {
    const result = nutritionPerPortion([{ scaled: { amount: 1, unit: 'stk' }, ingredient: facts({ kcal_per_100g: 50 }) }], 1)
    expect(result.incomplete).toBe(true)
    expect(result.perPortion.kcal).toBe(0)
    expect(result.gramsPerPortion).toBe(0)
  })

  it('uses the scaled amounts, so per-portion values stay stable when scaling', () => {
    type Line = { amount: number; unit: Unit; reference_type: ReferenceType | null; ingredient: NutritionFacts }
    const lines: Line[] = [
      { amount: 260, unit: 'g', reference_type: null, ingredient: facts({ kcal_per_100g: 200, protein_per_100g: 20 }) },
    ]
    expect(nutritionPerPortion(scaleLines(lines, 2, 2), 2).perPortion.protein).toBeCloseTo(26)
    expect(nutritionPerPortion(scaleLines(lines, 4, 2), 4).perPortion.protein).toBeCloseTo(26)
  })
})

describe('roundNutrition', () => {
  it('rounds energy to 10 and grams like a nutrition label', () => {
    expect(
      roundNutrition({
        kcal: 678.4,
        kj: 2843.6,
        protein: 37.15,
        carbs: 55.5,
        sugar: 8.64,
        fat: 29.4,
        saturatedFat: 3.06,
        fiber: 8.96,
        salt: 1.27,
      }),
    ).toEqual({ kcal: 680, kj: 2840, protein: 37, carbs: 56, sugar: 8.6, fat: 29, saturatedFat: 3.1, fiber: 9, salt: 1.3 })
  })
})

describe('helpers', () => {
  it('computes the share of a daily target', () => {
    expect(dailyShare(53, 80)).toBe(66)
    expect(dailyShare(40, 100)).toBe(40)
    expect(dailyShare(10, 0)).toBe(0)
  })

  it('rounds the portion weight to 10 g', () => {
    expect(roundPortionGrams(523)).toBe(520)
    expect(roundPortionGrams(157.5)).toBe(160)
  })

  it('formats grams with a decimal point', () => {
    expect(formatGrams(3.1)).toBe('3.1 g')
    expect(formatGrams(50)).toBe('50 g')
  })
})
