import type { SideType, Unit } from './types'
import { roundAmount, toBaseUnit, type Quantity } from './units'

/** Grams per portion for side dishes (user_reference_amounts). */
export type ReferenceAmounts = Partial<Record<SideType, number>>

export type ScalableLine = {
  amount: number
  unit: Unit
  side_type: SideType | null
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
  if (line.side_type) {
    const reference = referenceAmounts[line.side_type]
    if (reference !== undefined && reference > 0) {
      return { amount: roundAmount(reference * portions, 'g'), unit: 'g' }
    }
  }
  const base = toBaseUnit(line.amount, line.unit)
  const factor = basePortions > 0 ? portions / basePortions : 1
  return { amount: roundAmount(base.amount * factor, base.unit), unit: base.unit }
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
