import { scaleLines, type ReferenceAmounts, type ScalableLine } from './scaling'
import { formatNumber, type BaseUnit, type Quantity } from './units'

/** Approximate grams per unit (docs/SPEC.md). Pieces use the ingredient's grams_per_piece. */
const GRAMS_PER_UNIT: Record<Exclude<BaseUnit, 'stk'>, number> = {
  g: 1,
  ml: 1,
  el: 15,
  tl: 5,
  prise: 0.5,
}

/** Values per 100 g, as stored on public.ingredients (Swiss nutrition table). */
export type NutritionFacts = {
  grams_per_piece: number | null
  kcal_per_100g: number
  kj_per_100g: number
  protein_per_100g: number
  carbs_per_100g: number
  sugar_per_100g: number
  fat_per_100g: number
  saturated_fat_per_100g: number
  fiber_per_100g: number
  salt_per_100g: number
  nutrition_source?: 'blv' | 'schaetzung'
}

export type NutritionValues = {
  kcal: number
  kj: number
  protein: number
  carbs: number
  sugar: number
  fat: number
  saturatedFat: number
  fiber: number
  salt: number
}

const FIELDS: readonly [keyof NutritionValues, keyof NutritionFacts][] = [
  ['kcal', 'kcal_per_100g'],
  ['kj', 'kj_per_100g'],
  ['protein', 'protein_per_100g'],
  ['carbs', 'carbs_per_100g'],
  ['sugar', 'sugar_per_100g'],
  ['fat', 'fat_per_100g'],
  ['saturatedFat', 'saturated_fat_per_100g'],
  ['fiber', 'fiber_per_100g'],
  ['salt', 'salt_per_100g'],
]

const emptyValues = (): NutritionValues => ({
  kcal: 0,
  kj: 0,
  protein: 0,
  carbs: 0,
  sugar: 0,
  fat: 0,
  saturatedFat: 0,
  fiber: 0,
  salt: 0,
})

export type NutritionResult = {
  perPortion: NutritionValues
  /** Weight of one portion in grams (sum of the raw ingredients). */
  gramsPerPortion: number
  /** True if a line could not be converted to grams (piece without grams_per_piece). */
  incomplete: boolean
  /** How many ingredient lines use values from the Swiss Food Composition Database vs. estimates. */
  sources: { blv: number; estimated: number }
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
  const total = emptyValues()
  const sources = { blv: 0, estimated: 0 }
  let incomplete = false
  let totalGrams = 0

  for (const { scaled, ingredient } of lines) {
    if (ingredient.nutrition_source === 'blv') sources.blv++
    else sources.estimated++

    const grams = toGrams(scaled, ingredient.grams_per_piece)
    if (grams === null) {
      incomplete = true
      continue
    }
    totalGrams += grams
    const factor = grams / 100
    for (const [key, column] of FIELDS) total[key] += (ingredient[column] as number) * factor
  }

  const divisor = portions > 0 ? portions : 1
  const perPortion = emptyValues()
  for (const [key] of FIELDS) perPortion[key] = total[key] / divisor
  return { perPortion, gramsPerPortion: totalGrams / divisor, incomplete, sources }
}

/** Gram values like on a nutrition label: whole grams from 10 g, one decimal below. */
function roundGrams(value: number): number {
  return value >= 10 ? Math.round(value) : Math.round(value * 10) / 10
}

/** Display rounding: energy to 10, grams like on a nutrition label, salt to 0.1 g. */
export function roundNutrition(values: NutritionValues): NutritionValues {
  return {
    kcal: Math.round(values.kcal / 10) * 10,
    kj: Math.round(values.kj / 10) * 10,
    protein: roundGrams(values.protein),
    carbs: roundGrams(values.carbs),
    sugar: roundGrams(values.sugar),
    fat: roundGrams(values.fat),
    saturatedFat: roundGrams(values.saturatedFat),
    fiber: roundGrams(values.fiber),
    salt: Math.round(values.salt * 10) / 10,
  }
}

/** Share of a daily target in percent, e.g. protein of one portion vs. the daily protein target. */
export function dailyShare(value: number, dailyTarget: number): number {
  if (dailyTarget <= 0) return 0
  return Math.round((value / dailyTarget) * 100)
}

/** Portion weight for display, rounded to 10 g. */
export function roundPortionGrams(grams: number): number {
  return Math.round(grams / 10) * 10
}

/** `50 g`, `3.1 g` */
export function formatGrams(value: number): string {
  return `${formatNumber(value)} g`
}

/** Nutrition per portion of a recipe cooked for `portions` (amounts scaled and rounded first). */
export function recipeNutritionPerPortion(
  recipe: { base_portions: number; lines: readonly (ScalableLine & { ingredient: NutritionFacts })[] },
  portions: number,
  referenceAmounts: ReferenceAmounts = {},
): NutritionResult {
  return nutritionPerPortion(scaleLines(recipe.lines, portions, recipe.base_portions, referenceAmounts), portions)
}
