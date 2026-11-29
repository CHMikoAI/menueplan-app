import { scaleLines, type ReferenceAmounts, type ScalableLine } from './scaling'
import type { BaseUnit, Quantity } from './units'

/** Approximate grams per unit (docs/SPEC.md). Pieces use the ingredient's grams_per_piece. */
const GRAMS_PER_UNIT: Record<Exclude<BaseUnit, 'stk'>, number> = {
  g: 1,
  ml: 1,
  el: 15,
  tl: 5,
  prise: 0.5,
}

export type NutritionFacts = {
  grams_per_piece: number | null
  kcal_per_100g: number
  protein_per_100g: number
  carbs_per_100g: number
  fat_per_100g: number
  fiber_per_100g: number
}

export type NutritionValues = {
  kcal: number
  protein: number
  carbs: number
  fat: number
  fiber: number
}

export type NutritionResult = {
  perPortion: NutritionValues
  /** True if a line could not be converted to grams (piece without grams_per_piece). */
  incomplete: boolean
}

export function toGrams({ amount, unit }: Quantity, gramsPerPiece: number | null): number | null {
  if (unit === 'stk') return gramsPerPiece !== null && gramsPerPiece > 0 ? amount * gramsPerPiece : null
  return amount * GRAMS_PER_UNIT[unit]
}

/** Nutrition per portion, computed from the scaled amounts of all lines. */
export function nutritionPerPortion(
  lines: readonly { scaled: Quantity; ingredient: NutritionFacts }[],
  portions: number,
): NutritionResult {
  const total: NutritionValues = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
  let incomplete = false

  for (const { scaled, ingredient } of lines) {
    const grams = toGrams(scaled, ingredient.grams_per_piece)
    if (grams === null) {
      incomplete = true
      continue
    }
    const factor = grams / 100
    total.kcal += ingredient.kcal_per_100g * factor
    total.protein += ingredient.protein_per_100g * factor
    total.carbs += ingredient.carbs_per_100g * factor
    total.fat += ingredient.fat_per_100g * factor
    total.fiber += ingredient.fiber_per_100g * factor
  }

  const divisor = portions > 0 ? portions : 1
  return {
    perPortion: {
      kcal: total.kcal / divisor,
      protein: total.protein / divisor,
      carbs: total.carbs / divisor,
      fat: total.fat / divisor,
      fiber: total.fiber / divisor,
    },
    incomplete,
  }
}

/** Display rounding: kcal to 10, grams to 1. */
export function roundNutrition(values: NutritionValues): NutritionValues {
  return {
    kcal: Math.round(values.kcal / 10) * 10,
    protein: Math.round(values.protein),
    carbs: Math.round(values.carbs),
    fat: Math.round(values.fat),
    fiber: Math.round(values.fiber),
  }
}

/** Nutrition per portion of a recipe cooked for `portions` (amounts scaled and rounded first). */
export function recipeNutritionPerPortion(
  recipe: { base_portions: number; lines: readonly (ScalableLine & { ingredient: NutritionFacts })[] },
  portions: number,
  referenceAmounts: ReferenceAmounts = {},
): NutritionResult {
  return nutritionPerPortion(scaleLines(recipe.lines, portions, recipe.base_portions, referenceAmounts), portions)
}
