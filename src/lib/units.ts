import type { Unit } from './types'

/** Units used for calculation and merging. kg and l are converted to g and ml. */
export type BaseUnit = Exclude<Unit, 'kg' | 'l'>

export type Quantity = { amount: number; unit: BaseUnit }

const EPSILON = 1e-9

export function toBaseUnit(amount: number, unit: Unit): Quantity {
  if (unit === 'kg') return { amount: amount * 1000, unit: 'g' }
  if (unit === 'l') return { amount: amount * 1000, unit: 'ml' }
  return { amount, unit }
}

/**
 * Rounding rules (docs/SPEC.md):
 * g and ml to 5 (at least 5), EL and TL to 0.5 (at least 0.5), pieces and pinches up to whole numbers.
 */
export function roundAmount(amount: number, unit: BaseUnit): number {
  if (!(amount > 0)) return 0
  switch (unit) {
    case 'g':
    case 'ml':
      return Math.max(5, Math.round(amount / 5) * 5)
    case 'el':
    case 'tl':
      return Math.max(0.5, Math.round(amount * 2) / 2)
    case 'stk':
    case 'prise':
      return Math.max(1, Math.ceil(amount - EPSILON))
  }
}

/** Number with a decimal point and at most two decimals, e.g. `1.25`. */
export function formatNumber(value: number): string {
  return String(Number(value.toFixed(2)))
}

/** Halves as fraction for counted units, e.g. `1½`. */
function formatWithHalf(value: number): string {
  const whole = Math.floor(value + EPSILON)
  const rest = value - whole
  if (Math.abs(rest - 0.5) < EPSILON) return whole === 0 ? '½' : `${whole}½`
  return formatNumber(value)
}

/** Display string for an amount, e.g. `400 g`, `1.2 kg`, `1½ EL`, `2 Stk.`, `2 Prisen`. */
export function formatQuantity({ amount, unit }: Quantity): string {
  switch (unit) {
    case 'g':
      return amount >= 1000 ? `${formatNumber(amount / 1000)} kg` : `${formatNumber(amount)} g`
    case 'ml':
      return amount >= 1000 ? `${formatNumber(amount / 1000)} l` : `${formatNumber(amount)} ml`
    case 'el':
      return `${formatWithHalf(amount)} EL`
    case 'tl':
      return `${formatWithHalf(amount)} TL`
    case 'stk':
      return `${formatWithHalf(amount)} Stk.`
    case 'prise':
      return amount === 1 ? '1 Prise' : `${formatWithHalf(amount)} Prisen`
  }
}
