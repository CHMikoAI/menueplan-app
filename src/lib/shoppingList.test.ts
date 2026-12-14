import { describe, expect, it } from 'vitest'
import {
  buildShoppingList,
  itemKey,
  planToShoppingLines,
  type PlannedRecipe,
  type ShoppingIngredient,
} from './shoppingList'

const zwiebeln: ShoppingIngredient = { id: 'zwiebeln', name: 'Zwiebeln', category: 'gemuese_fruechte' }
const knoblauch: ShoppingIngredient = { id: 'knoblauch', name: 'Knoblauchzehen', category: 'gemuese_fruechte' }
const kartoffeln: ShoppingIngredient = { id: 'kartoffeln', name: 'Kartoffeln', category: 'gemuese_fruechte' }
const lachs: ShoppingIngredient = { id: 'lachs', name: 'Lachsfilet', category: 'fleisch_fisch' }
const reis: ShoppingIngredient = { id: 'reis', name: 'Basmatireis', category: 'vorrat_trocken' }
const oel: ShoppingIngredient = { id: 'oel', name: 'Olivenöl', category: 'vorrat_trocken' }
const crevetten: ShoppingIngredient = { id: 'crevetten', name: 'Crevetten (TK)', category: 'tiefkuehl' }
const milch: ShoppingIngredient = { id: 'milch', name: 'Milch', category: 'milch_eier' }

const ofenlachs: PlannedRecipe = {
  recipeId: 'r1',
  day: 1,
  portions: 2,
  recipe: {
    title: 'Ofenlachs',
    base_portions: 2,
    lines: [
      { ingredient: lachs, amount: 260, unit: 'g', reference_type: null },
      { ingredient: kartoffeln, amount: 1, unit: 'kg', reference_type: null },
      { ingredient: knoblauch, amount: 2, unit: 'stk', reference_type: null },
      { ingredient: oel, amount: 2, unit: 'el', reference_type: null },
      { ingredient: milch, amount: 0.25, unit: 'l', reference_type: null },
    ],
  },
}

const chili: PlannedRecipe = {
  recipeId: 'r2',
  day: 3,
  portions: 3,
  recipe: {
    title: 'Chili',
    base_portions: 2,
    lines: [
      { ingredient: zwiebeln, amount: 1, unit: 'stk', reference_type: null },
      { ingredient: knoblauch, amount: 2, unit: 'stk', reference_type: null },
      { ingredient: kartoffeln, amount: 300, unit: 'g', reference_type: null },
      { ingredient: reis, amount: 120, unit: 'g', reference_type: 'reis' },
      { ingredient: oel, amount: 1, unit: 'el', reference_type: null },
      { ingredient: milch, amount: 200, unit: 'ml', reference_type: null },
    ],
  },
}

const pasta: PlannedRecipe = {
  recipeId: 'r3',
  day: 5,
  portions: 2,
  recipe: {
    title: 'Pasta',
    base_portions: 2,
    lines: [
      { ingredient: zwiebeln, amount: 100, unit: 'g', reference_type: null },
      { ingredient: crevetten, amount: 250, unit: 'g', reference_type: null },
    ],
  },
}

function build(planned: PlannedRecipe[], pantry: string[] = [], references = {}) {
  return buildShoppingList(planToShoppingLines(planned, references), new Set(pantry))
}

function findItem(list: ReturnType<typeof build>, key: string) {
  return [...list.sections.flatMap((s) => s.items), ...list.pantry].find((i) => i.key === key)
}

describe('buildShoppingList', () => {
  it('merges the same ingredient and unit across recipes', () => {
    const list = build([ofenlachs, chili])
    const garlic = findItem(list, 'knoblauch:stk')
    // 2 (Ofenlachs) + 3 (Chili, 2 × 3/2)
    expect(garlic?.quantity).toEqual({ amount: 5, unit: 'stk' })
    expect(garlic?.sources.map((s) => [s.recipeTitle, s.day, s.quantity.amount])).toEqual([
      ['Ofenlachs', 1, 2],
      ['Chili', 3, 3],
    ])
  })

  it('converts kg to g and l to ml before merging', () => {
    const list = build([ofenlachs, chili])
    expect(findItem(list, 'kartoffeln:g')?.quantity).toEqual({ amount: 1450, unit: 'g' })
    expect(findItem(list, 'milch:ml')?.quantity).toEqual({ amount: 550, unit: 'ml' })
    expect(findItem(list, 'kartoffeln:kg')).toBeUndefined()
  })

  it('keeps incompatible units apart', () => {
    const list = build([chili, pasta])
    expect(findItem(list, 'zwiebeln:stk')?.quantity).toEqual({ amount: 2, unit: 'stk' })
    expect(findItem(list, 'zwiebeln:g')?.quantity).toEqual({ amount: 100, unit: 'g' })
  })

  it('uses the reference amount for tagged lines: own value, otherwise the standard', () => {
    expect(findItem(build([chili], [], { reis: 70 }), 'reis:g')?.quantity).toEqual({ amount: 210, unit: 'g' })
    expect(findItem(build([chili]), 'reis:g')?.quantity).toEqual({ amount: 225, unit: 'g' })
  })

  it('moves pantry ingredients to their own collapsed group', () => {
    const list = build([ofenlachs, chili], ['oel'])
    expect(list.pantry.map((i) => i.key)).toEqual(['oel:el'])
    expect(list.pantry[0]?.quantity).toEqual({ amount: 3.5, unit: 'el' })
    expect(list.sections.flatMap((s) => s.items).some((i) => i.ingredientId === 'oel')).toBe(false)
  })

  it('sorts sections by store area and items by name', () => {
    const list = build([ofenlachs, chili, pasta])
    expect(list.sections.map((s) => s.category)).toEqual([
      'gemuese_fruechte',
      'fleisch_fisch',
      'milch_eier',
      'vorrat_trocken',
      'tiefkuehl',
    ])
    expect(list.sections[0]?.items.map((i) => i.name)).toEqual(['Kartoffeln', 'Knoblauchzehen', 'Zwiebeln', 'Zwiebeln'])
  })

  it('builds stable item keys from ingredient and unit', () => {
    expect(itemKey('abc', 'g')).toBe('abc:g')
    const list = build([ofenlachs])
    expect(list.sections.flatMap((s) => s.items).map((i) => i.key)).toContain('lachs:g')
  })

  it('returns an empty list for an empty plan', () => {
    expect(build([])).toEqual({ sections: [], pantry: [] })
  })
})
