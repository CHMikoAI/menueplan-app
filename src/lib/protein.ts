import type { ActivityLevel } from './types'

/** Protein per kg body weight and day: «Normal» 1 g, «Sport» 1.6 g. */
export const PROTEIN_PER_KG: Record<ActivityLevel, number> = { normal: 1, sport: 1.6 }

/** Daily target as long as no body weight is entered. */
export const DEFAULT_PROTEIN_TARGET_G = 80

/** Limits of the columns user_settings.body_weight_kg and user_settings.protein_target_g. */
export const BODY_WEIGHT_RANGE = { min: 30, max: 250 } as const
export const PROTEIN_TARGET_RANGE = { min: 20, max: 300 } as const

export type ProteinSettings = {
  body_weight_kg: number | null
  activity_level: ActivityLevel
  protein_target_g: number | null
}

export type ProteinTarget = {
  /** Grams per day the app works with. */
  grams: number
  /** `own`: the user's value, `body_weight`: computed, `default`: no weight entered yet. */
  source: 'own' | 'body_weight' | 'default'
  /** The value without the user's own target (from the body weight, otherwise the default). */
  computedGrams: number
}

function clamp(value: number, range: { min: number; max: number }): number {
  return Math.min(range.max, Math.max(range.min, value))
}

/** Daily protein target (docs/SPEC.md, «Proteinbedarf»): own value, else weight × factor, else 80 g. */
export function dailyProteinTarget(settings: ProteinSettings): ProteinTarget {
  const weight = settings.body_weight_kg
  const hasWeight = weight !== null && weight > 0
  const computedGrams = hasWeight
    ? clamp(Math.round(weight * PROTEIN_PER_KG[settings.activity_level]), PROTEIN_TARGET_RANGE)
    : DEFAULT_PROTEIN_TARGET_G

  const own = settings.protein_target_g
  if (own !== null && own > 0) return { grams: own, source: 'own', computedGrams }
  return { grams: computedGrams, source: hasWeight ? 'body_weight' : 'default', computedGrams }
}

export type BodyWeightInput = { valid: true; kg: number | null } | { valid: false }

/** Reads the weight field: empty means no weight, decimals are rounded to whole kg. */
export function parseBodyWeight(input: string): BodyWeightInput {
  const text = input.trim().replace(',', '.')
  if (text === '') return { valid: true, kg: null }
  if (!/^\d+(\.\d*)?$/.test(text)) return { valid: false }
  const kg = Math.round(Number(text))
  if (kg < BODY_WEIGHT_RANGE.min || kg > BODY_WEIGHT_RANGE.max) return { valid: false }
  return { valid: true, kg }
}

/** Step of the stepper for the own target. */
export const PROTEIN_TARGET_STEP = 5

/** Next own target from the stepper: to the next multiple of 5 (78 → 80 → 85), within the limits. */
export function stepProteinTarget(current: number, direction: 'up' | 'down'): number {
  const step = PROTEIN_TARGET_STEP
  const next = direction === 'up' ? Math.floor(current / step) * step + step : Math.ceil(current / step) * step - step
  return clamp(next, PROTEIN_TARGET_RANGE)
}
