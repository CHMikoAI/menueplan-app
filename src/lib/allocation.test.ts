import { describe, expect, it } from 'vitest'
import { allocate, effectiveShoppingDay, findFreshnessViolations, type AllocationRecipe } from './allocation'
import type { Weekday } from './types'

const lachs: AllocationRecipe = { id: 'lachs', freshness: 'frisch', protein_source: 'fisch', active_minutes: 15 }
const teriyaki: AllocationRecipe = { id: 'teriyaki', freshness: 'frisch', protein_source: 'gefluegel', active_minutes: 25 }
const chili: AllocationRecipe = { id: 'chili', freshness: 'frisch', protein_source: 'rind', active_minutes: 20 }
const dal: AllocationRecipe = { id: 'dal', freshness: 'robust', protein_source: 'huelsenfruechte', active_minutes: 15 }
const shakshuka: AllocationRecipe = { id: 'shakshuka', freshness: 'robust', protein_source: 'eier_milch', active_minutes: 20 }
const pasta: AllocationRecipe = { id: 'pasta', freshness: 'robust', protein_source: 'fisch', active_minutes: 20 }

const MO_MI_FR: Weekday[] = [1, 3, 5]

function dayOf(result: ReturnType<typeof allocate>, recipeId: string): number | undefined {
  if (result.status !== 'ok') throw new Error('expected ok')
  return result.assignments.find((a) => a.recipeId === recipeId)?.day
}

describe('allocate', () => {
  it('puts frisch recipes within the freshness limit (rule 1)', () => {
    const result = allocate({ recipes: [dal, lachs, teriyaki], cookingDays: MO_MI_FR, shoppingDay: 1, shortDays: [] })
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    expect(result.violations).toEqual([])
    expect([dayOf(result, 'lachs'), dayOf(result, 'teriyaki')].sort()).toEqual([1, 3])
    expect(dayOf(result, 'dal')).toBe(5)
  })

  it('reports a violation when rule 1 cannot be met and minimizes the excess', () => {
    const result = allocate({
      recipes: [lachs, teriyaki],
      cookingDays: MO_MI_FR,
      shoppingDay: 1,
      shortDays: [],
      freshMaxDays: 1,
    })
    if (result.status !== 'ok') throw new Error('expected ok')
    // Only Monday is allowed; the second frisch recipe goes to Wednesday (1 day over), not Friday.
    expect(result.assignments.map((a) => a.day)).toEqual([1, 3])
    expect(result.violations).toHaveLength(1)
    expect(result.violations[0]).toMatchObject({ day: 3, daysAfterShopping: 2 })
  })

  it('takes the best possible plan with three frisch recipes', () => {
    const result = allocate({ recipes: [lachs, teriyaki, chili], cookingDays: MO_MI_FR, shoppingDay: 1, shortDays: [] })
    if (result.status !== 'ok') throw new Error('expected ok')
    expect(result.assignments).toHaveLength(3)
    expect(result.violations).toHaveLength(1)
    expect(result.violations[0]?.day).toBe(5)
  })

  it('puts the recipe with the shortest active time on a short day (rule 2)', () => {
    const result = allocate({ recipes: [lachs, teriyaki, dal], cookingDays: MO_MI_FR, shoppingDay: 1, shortDays: [3] })
    if (result.status !== 'ok') throw new Error('expected ok')
    expect(result.violations).toEqual([])
    // Lachs (15 min) and Teriyaki (25 min) must stay on Mo/Mi; the quicker one goes to the short day.
    expect(dayOf(result, 'lachs')).toBe(3)
    expect(dayOf(result, 'teriyaki')).toBe(1)
    expect(dayOf(result, 'dal')).toBe(5)
  })

  it('avoids the same protein source on consecutive cooking days (rule 3)', () => {
    const result = allocate({ recipes: [lachs, pasta, dal], cookingDays: MO_MI_FR, shoppingDay: 1, shortDays: [] })
    if (result.status !== 'ok') throw new Error('expected ok')
    expect(dayOf(result, 'lachs')).toBe(1)
    expect(dayOf(result, 'dal')).toBe(3)
    expect(dayOf(result, 'pasta')).toBe(5)
  })

  it('never breaks rule 1 for a soft rule', () => {
    // Short day Monday would prefer the quick Dal there, but both frisch recipes need Mo/Mi.
    const result = allocate({ recipes: [teriyaki, chili, dal], cookingDays: MO_MI_FR, shoppingDay: 1, shortDays: [1] })
    if (result.status !== 'ok') throw new Error('expected ok')
    expect(result.violations).toEqual([])
    expect(dayOf(result, 'dal')).toBe(5)
    expect(dayOf(result, 'chili')).toBe(1) // 20 min is quicker than 25 min
  })

  it('reports too many recipes for the cooking days', () => {
    const result = allocate({ recipes: [lachs, teriyaki, dal, shakshuka], cookingDays: MO_MI_FR, shoppingDay: 1, shortDays: [] })
    expect(result).toEqual({ status: 'too_many_recipes', recipeCount: 4, dayCount: 3 })
  })

  it('leaves days empty when there are fewer recipes, filling early days first', () => {
    const result = allocate({ recipes: [dal, shakshuka], cookingDays: MO_MI_FR, shoppingDay: 1, shortDays: [] })
    if (result.status !== 'ok') throw new Error('expected ok')
    expect(result.assignments.map((a) => a.day)).toEqual([1, 3])
  })

  it('prefers leaving a short day empty', () => {
    const result = allocate({ recipes: [dal, shakshuka], cookingDays: MO_MI_FR, shoppingDay: 1, shortDays: [1] })
    if (result.status !== 'ok') throw new Error('expected ok')
    expect(result.assignments.map((a) => a.day)).toEqual([3, 5])
  })

  it('counts days after shopping across the weekly cycle', () => {
    // Shopping on Thursday: Monday is 4 days later, Thursday 0, Saturday 2.
    const result = allocate({ recipes: [dal, lachs, shakshuka], cookingDays: [1, 4, 6], shoppingDay: 4, shortDays: [] })
    if (result.status !== 'ok') throw new Error('expected ok')
    expect(result.violations).toEqual([])
    expect(dayOf(result, 'lachs')).toBe(4)
  })

  it('counts from the first cooking day without a shopping day', () => {
    // Cooking Tue/Thu/Sat: Tuesday counts as the shopping day, so both frisch recipes fit (0 and 2 days).
    const flexible = allocate({ recipes: [dal, lachs, teriyaki], cookingDays: [6, 2, 4], shoppingDay: null, shortDays: [] })
    if (flexible.status !== 'ok') throw new Error('expected ok')
    expect(flexible.violations).toEqual([])
    expect(dayOf(flexible, 'dal')).toBe(6)

    // The same week with shopping on Monday: Thursday is 3 days later, one frisch recipe is too late.
    const monday = allocate({ recipes: [dal, lachs, teriyaki], cookingDays: [2, 4, 6], shoppingDay: 1, shortDays: [] })
    if (monday.status !== 'ok') throw new Error('expected ok')
    expect(monday.violations).toHaveLength(1)
  })

  it('ignores duplicate cooking days and handles empty input', () => {
    expect(allocate({ recipes: [], cookingDays: [1, 1, 3], shoppingDay: 1, shortDays: [] })).toEqual({
      status: 'ok',
      assignments: [],
      violations: [],
    })
    expect(allocate({ recipes: [dal], cookingDays: [], shoppingDay: 1, shortDays: [] }).status).toBe('too_many_recipes')
    expect(allocate({ recipes: [dal], cookingDays: [], shoppingDay: null, shortDays: [] }).status).toBe('too_many_recipes')
  })

  it('handles the maximum of 7 recipes on 7 days', () => {
    const recipes = [lachs, teriyaki, chili, dal, shakshuka, pasta, { ...dal, id: 'dal2' }]
    const started = performance.now()
    const result = allocate({ recipes, cookingDays: [1, 2, 3, 4, 5, 6, 7], shoppingDay: 1, shortDays: [2, 4] })
    expect(performance.now() - started).toBeLessThan(1000)
    if (result.status !== 'ok') throw new Error('expected ok')
    expect(new Set(result.assignments.map((a) => a.day)).size).toBe(7)
    expect(result.violations).toEqual([])
  })
})

describe('findFreshnessViolations', () => {
  it('checks a saved plan against the shopping day', () => {
    const byId = new Map([lachs, dal].map((r) => [r.id, r]))
    const violations = findFreshnessViolations(
      [
        { recipeId: 'dal', day: 5 },
        { recipeId: 'lachs', day: 5 },
      ],
      byId,
      1,
      2,
    )
    expect(violations).toEqual([{ recipeId: 'lachs', day: 5, daysAfterShopping: 4 }])
  })
})

describe('effectiveShoppingDay', () => {
  it('uses the shopping day when there is one', () => {
    expect(effectiveShoppingDay(4, [1, 3, 5])).toBe(4)
  })

  it('falls back to the first cooking day', () => {
    expect(effectiveShoppingDay(null, [5, 3, 6])).toBe(3)
    expect(effectiveShoppingDay(null, [])).toBe(1)
  })
})
