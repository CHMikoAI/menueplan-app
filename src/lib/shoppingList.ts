import { CATEGORY_ORDER } from './constants'
import { scaleLine, type ReferenceAmounts, type ScalableLine } from './scaling'
import type { Category, Weekday } from './types'
import type { BaseUnit, Quantity } from './units'

export type ShoppingIngredient = { id: string; name: string; category: Category }

/** One scaled ingredient line from one planned recipe. */
export type ShoppingSourceLine = {
  ingredient: ShoppingIngredient
  quantity: Quantity
  recipeId: string
  recipeTitle: string
  day: Weekday
}

export type ShoppingSource = {
  recipeId: string
  recipeTitle: string
  day: Weekday
  quantity: Quantity
}

export type ShoppingItem = {
  /** Stable key for the check state: `${ingredient_id}:${unit}` (unit after kg->g, l->ml). */
  key: string
  ingredientId: string
  name: string
  category: Category
  quantity: Quantity
  sources: ShoppingSource[]
}

export type ShoppingSection = { category: Category; items: ShoppingItem[] }

export type ShoppingList = {
  sections: ShoppingSection[]
  /** Ingredients the user usually has at home, shown collapsed under «Vorrat checken». */
  pantry: ShoppingItem[]
}

export function itemKey(ingredientId: string, unit: BaseUnit): string {
  return `${ingredientId}:${unit}`
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'de-CH')

/**
 * Merges the lines of all planned recipes: same ingredient and unit are summed
 * (g/kg and ml/l are already normalized), incompatible units stay separate.
 */
export function buildShoppingList(
  lines: readonly ShoppingSourceLine[],
  pantryIngredientIds: ReadonlySet<string>,
): ShoppingList {
  const items = new Map<string, ShoppingItem>()

  for (const line of lines) {
    const key = itemKey(line.ingredient.id, line.quantity.unit)
    let item = items.get(key)
    if (!item) {
      item = {
        key,
        ingredientId: line.ingredient.id,
        name: line.ingredient.name,
        category: line.ingredient.category,
        quantity: { amount: 0, unit: line.quantity.unit },
        sources: [],
      }
      items.set(key, item)
    }
    item.quantity = { amount: item.quantity.amount + line.quantity.amount, unit: item.quantity.unit }
    item.sources.push({
      recipeId: line.recipeId,
      recipeTitle: line.recipeTitle,
      day: line.day,
      quantity: line.quantity,
    })
  }

  const all = [...items.values()]
  for (const item of all) item.sources.sort((a, b) => a.day - b.day)

  const pantry = all.filter((item) => pantryIngredientIds.has(item.ingredientId)).sort(byName)
  const regular = all.filter((item) => !pantryIngredientIds.has(item.ingredientId))

  const sections = CATEGORY_ORDER.map((category) => ({
    category,
    items: regular.filter((item) => item.category === category).sort(byName),
  })).filter((section) => section.items.length > 0)

  return { sections, pantry }
}

export type PlannedRecipe = {
  recipeId: string
  day: Weekday
  portions: number
  recipe: {
    title: string
    base_portions: number
    lines: readonly (ScalableLine & { ingredient: ShoppingIngredient })[]
  }
}

/** Scales every planned recipe and returns the lines for buildShoppingList. */
export function planToShoppingLines(
  planned: readonly PlannedRecipe[],
  referenceAmounts: ReferenceAmounts = {},
): ShoppingSourceLine[] {
  return planned.flatMap(({ recipeId, day, portions, recipe }) =>
    recipe.lines.map((line) => ({
      ingredient: line.ingredient,
      quantity: scaleLine(line, portions, recipe.base_portions, referenceAmounts),
      recipeId,
      recipeTitle: recipe.title,
      day,
    })),
  )
}
