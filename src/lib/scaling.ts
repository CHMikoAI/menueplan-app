import type { SideType, Unit } from './types'
import { roundAmount, toBaseUnit, type Quantity } from './units'

/** Grams per portion for side dishes (user_reference_amounts). */
export type ReferenceAmounts = Partial<Record<SideType, number>>

export type ScalableLine = {
  amount: number
  unit: Unit
  side_type: SideType | null
}

/** Unrounded scaled quantity of a line (side dish with reference: reference × portions, in g). */
export function rawScaledQuantity(
  line: ScalableLine,
  portions: number,
  basePortions: number,
  referenceAmounts: ReferenceAmounts = {},
): Quantity {
  if (line.side_type) {
    const reference = referenceAmounts[line.side_type]
    if (reference !== undefined && reference > 0) return { amount: reference * portions, unit: 'g' }
  }
  const base = toBaseUnit(line.amount, line.unit)
  const factor = basePortions > 0 ? portions / basePortions : 1
  return { amount: base.amount * factor, unit: base.unit }
}

/**
 * Scales one recipe line to the wanted number of portions (docs/SPEC.md, «Mengen»):
 * - side dish with a user reference amount: reference × portions, in g
 * - everything else: amount × portions / base_portions
 * The result is rounded per unit.
 */
export function scaleLine(
  line: ScalableLine,
  portions: number,
  basePortions: number,
  referenceAmounts: ReferenceAmounts = {},
): Quantity {
  const raw = rawScaledQuantity(line, portions, basePortions, referenceAmounts)
  return { amount: roundAmount(raw.amount, raw.unit), unit: raw.unit }
}

/** Scaled amount of the part of a line used in one step (share 0..1), rounded per unit. */
export function scaleLineShare(
  line: ScalableLine,
  share: number,
  portions: number,
  basePortions: number,
  referenceAmounts: ReferenceAmounts = {},
): Quantity {
  const raw = rawScaledQuantity(line, portions, basePortions, referenceAmounts)
  return { amount: roundAmount(raw.amount * share, raw.unit), unit: raw.unit }
}

export type ScaledLine<L extends ScalableLine> = L & { scaled: Quantity }

/** Scales all lines of a recipe and keeps the original line data next to the result. */
export function scaleLines<L extends ScalableLine>(
  lines: readonly L[],
  portions: number,
  basePortions: number,
  referenceAmounts: ReferenceAmounts = {},
): ScaledLine<L>[] {
  return lines.map((line) => ({ ...line, scaled: scaleLine(line, portions, basePortions, referenceAmounts) }))
}

export type StepIngredientUse = { recipe_ingredient_id: string; share: number }

/** The lines a step uses, with the scaled amount of its share, in recipe order. */
export function scaleStepLines<L extends ScalableLine & { id: string; position: number }>(
  uses: readonly StepIngredientUse[],
  lines: readonly L[],
  portions: number,
  basePortions: number,
  referenceAmounts: ReferenceAmounts = {},
): ScaledLine<L>[] {
  const byId = new Map(lines.map((line) => [line.id, line]))
  return uses
    .flatMap((use) => {
      const line = byId.get(use.recipe_ingredient_id)
      if (!line) return []
      return [{ ...line, scaled: scaleLineShare(line, use.share, portions, basePortions, referenceAmounts) }]
    })
    .sort((a, b) => a.position - b.position)
}
