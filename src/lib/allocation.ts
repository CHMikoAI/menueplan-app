import { FRESH_MAX_DAYS_AFTER_SHOPPING } from './constants'
import type { Freshness, ProteinSource, Weekday } from './types'
import { daysAfterShopping } from './week'

export type AllocationRecipe = {
  id: string
  freshness: Freshness
  protein_source: ProteinSource
  active_minutes: number
}

export type AllocationInput = {
  recipes: readonly AllocationRecipe[]
  cookingDays: readonly Weekday[]
  /** `null`: no fixed shopping day, see effectiveShoppingDay. */
  shoppingDay: Weekday | null
  shortDays: readonly Weekday[]
  freshMaxDays?: number
}

export type Assignment = { recipeId: string; day: Weekday }

export type FreshnessViolation = { recipeId: string; day: Weekday; daysAfterShopping: number }

export type AllocationResult =
  | { status: 'too_many_recipes'; recipeCount: number; dayCount: number }
  | { status: 'ok'; assignments: Assignment[]; violations: FreshnessViolation[] }

/** Penalty for two consecutive cooking days with the same protein source (rule 3). */
export const SAME_PROTEIN_PENALTY = 30

/** The spec limits the search to at most 7 recipes (one per weekday). */
export const MAX_RECIPES = 7

type Cost = [freshExcess: number, softScore: number, freshEarliness: number, fillEarliness: number]

function compareCost(a: Cost, b: Cost): number {
  for (let i = 0; i < a.length; i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}

/**
 * The day rule 1 counts from: the user's shopping day, or without a fixed one the first cooking
 * day of the week (shopping for the plan right before cooking starts).
 */
export function effectiveShoppingDay(shoppingDay: Weekday | null, cookingDays: readonly Weekday[]): Weekday {
  if (shoppingDay !== null) return shoppingDay
  return cookingDays.length > 0 ? (Math.min(...cookingDays) as Weekday) : 1
}

/** Frisch recipes planned later than allowed after the shopping day (rule 1). */
export function findFreshnessViolations(
  assignments: readonly Assignment[],
  recipesById: ReadonlyMap<string, Pick<AllocationRecipe, 'freshness'>>,
  shoppingDay: Weekday,
  freshMaxDays: number = FRESH_MAX_DAYS_AFTER_SHOPPING,
): FreshnessViolation[] {
  const violations: FreshnessViolation[] = []
  for (const { recipeId, day } of assignments) {
    if (recipesById.get(recipeId)?.freshness !== 'frisch') continue
    const after = daysAfterShopping(day, shoppingDay)
    if (after > freshMaxDays) violations.push({ recipeId, day, daysAfterShopping: after })
  }
  return violations.sort((a, b) => a.day - b.day)
}

/**
 * Allocates the chosen recipes to the cooking days (docs/SPEC.md, «Automatische Zuteilung»).
 * Without a shopping day, rule 1 counts from the first cooking day (effectiveShoppingDay).
 * All injective mappings recipe -> day are evaluated. Costs, compared in this order:
 * 1. rule 1 (hard): days beyond the freshness limit (0 when the rule can be met)
 * 2. rule 2 + 3 (soft): active minutes on short days + penalty for the same protein source
 *    on consecutive cooking days
 * 3. tie-breakers: frisch recipes as early as possible, then fill early cooking days first
 */
export function allocate(input: AllocationInput): AllocationResult {
  const { recipes } = input
  const freshMax = input.freshMaxDays ?? FRESH_MAX_DAYS_AFTER_SHOPPING
  const days = [...new Set(input.cookingDays)].sort((a, b) => a - b)
  const shortDays = new Set(input.shortDays)
  const shoppingDay = effectiveShoppingDay(input.shoppingDay, days)

  if (recipes.length > days.length || recipes.length > MAX_RECIPES) {
    return { status: 'too_many_recipes', recipeCount: recipes.length, dayCount: days.length }
  }
  if (recipes.length === 0) return { status: 'ok', assignments: [], violations: [] }

  const after = days.map((day) => daysAfterShopping(day, shoppingDay))
  // slotOf[recipeIndex] = index into `days`
  const slotOf: number[] = new Array<number>(recipes.length).fill(-1)
  const used: boolean[] = new Array<boolean>(days.length).fill(false)
  let best: { cost: Cost; slots: number[] } | null = null

  const evaluate = (): Cost => {
    let freshExcess = 0
    let freshEarliness = 0
    let fillEarliness = 0
    let shortMinutes = 0
    const recipeAtSlot: (AllocationRecipe | undefined)[] = new Array(days.length)

    recipes.forEach((recipe, i) => {
      const slot = slotOf[i] ?? -1
      const day = days[slot]
      const daysAfter = after[slot] ?? 0
      recipeAtSlot[slot] = recipe
      fillEarliness += daysAfter
      if (recipe.freshness === 'frisch') {
        freshExcess += Math.max(0, daysAfter - freshMax)
        freshEarliness += daysAfter
      }
      if (day !== undefined && shortDays.has(day)) shortMinutes += recipe.active_minutes
    })

    let samePairs = 0
    let previous: AllocationRecipe | undefined
    for (const recipe of recipeAtSlot) {
      if (!recipe) continue
      if (previous && previous.protein_source === recipe.protein_source) samePairs++
      previous = recipe
    }

    return [freshExcess, shortMinutes + SAME_PROTEIN_PENALTY * samePairs, freshEarliness, fillEarliness]
  }

  const search = (index: number) => {
    if (index === recipes.length) {
      const cost = evaluate()
      if (!best || compareCost(cost, best.cost) < 0) best = { cost, slots: [...slotOf] }
      return
    }
    for (let slot = 0; slot < days.length; slot++) {
      if (used[slot]) continue
      used[slot] = true
      slotOf[index] = slot
      search(index + 1)
      used[slot] = false
    }
  }

  search(0)

  const winner = best as { cost: Cost; slots: number[] } | null
  if (!winner) return { status: 'ok', assignments: [], violations: [] }

  const assignments: Assignment[] = recipes
    .map((recipe, i) => ({ recipeId: recipe.id, day: days[winner.slots[i] ?? 0] as Weekday }))
    .sort((a, b) => a.day - b.day)

  const recipesById = new Map(recipes.map((r) => [r.id, r]))
  return {
    status: 'ok',
    assignments,
    violations: findFreshnessViolations(assignments, recipesById, shoppingDay, freshMax),
  }
}
