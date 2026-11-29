import { describe, expect, it } from 'vitest'
import { nutritionPerPortion, roundNutrition, toGrams, type NutritionFacts } from './nutrition'
import { scaleLines } from './scaling'
import type { SideType, Unit } from './types'

function facts(partial: Partial<NutritionFacts>): NutritionFacts {
  return {
    grams_per_piece: null,
    kcal_per_100g: 0,
    protein_per_100g: 0,
    carbs_per_100g: 0,
    fat_per_100g: 0,
    fiber_per_100g: 0,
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
  it('sums all lines and divides by the portions', () => {
    const result = nutritionPerPortion(
      [
        { scaled: { amount: 200, unit: 'g' }, ingredient: facts({ kcal_per_100g: 100, protein_per_100g: 20 }) },
        { scaled: { amount: 1, unit: 'el' }, ingredient: facts({ kcal_per_100g: 900, fat_per_100g: 100 }) },
        { scaled: { amount: 2, unit: 'stk' }, ingredient: facts({ grams_per_piece: 50, carbs_per_100g: 10, fiber_per_100g: 2 }) },
      ],
      2,
    )
    expect(result.incomplete).toBe(false)
    expect(result.perPortion.kcal).toBeCloseTo((200 + 135) / 2)
    expect(result.perPortion.protein).toBeCloseTo(20)
    expect(result.perPortion.fat).toBeCloseTo(7.5)
    expect(result.perPortion.carbs).toBeCloseTo(5)
    expect(result.perPortion.fiber).toBeCloseTo(1)
  })

  it('flags pieces without a weight as incomplete', () => {
    const result = nutritionPerPortion([{ scaled: { amount: 1, unit: 'stk' }, ingredient: facts({ kcal_per_100g: 50 }) }], 1)
    expect(result.incomplete).toBe(true)
    expect(result.perPortion.kcal).toBe(0)
  })

  it('uses the scaled amounts, so per-portion values stay stable when scaling', () => {
    type Line = { amount: number; unit: Unit; side_type: SideType | null; ingredient: NutritionFacts }
    const lines: Line[] = [
      { amount: 260, unit: 'g', side_type: null, ingredient: facts({ kcal_per_100g: 200, protein_per_100g: 20 }) },
    ]
    const forTwo = nutritionPerPortion(scaleLines(lines, 2, 2), 2).perPortion
    const forFour = nutritionPerPortion(scaleLines(lines, 4, 2), 4).perPortion
    expect(forTwo.protein).toBeCloseTo(26)
    expect(forFour.protein).toBeCloseTo(26)
  })
})

describe('roundNutrition', () => {
  it('rounds kcal to 10 and grams to 1', () => {
    expect(roundNutrition({ kcal: 678.4, protein: 37.15, carbs: 55.5, fat: 29.4, fiber: 8.6 })).toEqual({
      kcal: 680,
      protein: 37,
      carbs: 56,
      fat: 29,
      fiber: 9,
    })
    expect(roundNutrition({ kcal: 674.9, protein: 0.4, carbs: 0, fat: 0, fiber: 0 }).kcal).toBe(670)
  })
})
