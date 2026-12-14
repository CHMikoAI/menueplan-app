import type { ReferenceType } from './types'

/** Grams per portion the user set for a reference type (user_reference_amounts). */
export type ReferenceAmounts = Partial<Record<ReferenceType, number>>

export type ReferenceDefinition = {
  /** The question in the profile, as a concrete example. */
  label: string
  /** What else the value applies to. */
  scope: string
  /** Standard in g per portion, uncooked. */
  standardGrams: number
  /** Step of the stepper in g. */
  step: number
}

/**
 * Reference amounts per portion (docs/SPEC.md, «Referenzwerte»), in display order.
 *
 * Standards follow the Swiss nutrition recommendations (SGE/BLV 2024) for one main meal:
 * 45–75 g pasta, rice or grains (dry), 200–300 g potatoes, 100–120 g meat, fish or seafood.
 * Pasta as the main dish uses the usual recipe amount of 100 g, meat and fish are rounded up to 125 g.
 */
export const REFERENCE_TYPES = {
  pasta_hauptgang: {
    label: 'Pasta für eine Carbonara',
    scope: 'Gilt für alle Pastagerichte.',
    standardGrams: 100,
    step: 5,
  },
  pasta_beilage: {
    label: 'Pasta als Beilage',
    scope: 'Zum Beispiel zu Geschnetzeltem oder Gulasch.',
    standardGrams: 60,
    step: 5,
  },
  reis: {
    label: 'Reis für ein Thai Curry',
    scope: 'Gilt für Reis zu Curry, Chili oder Bowl.',
    standardGrams: 75,
    step: 5,
  },
  kartoffeln: {
    label: 'Kartoffeln als Beilage',
    scope: 'Auch für Süsskartoffeln.',
    standardGrams: 250,
    step: 25,
  },
  couscous_quinoa: {
    label: 'Couscous für eine Bowl',
    scope: 'Auch für Quinoa und Bulgur.',
    standardGrams: 70,
    step: 5,
  },
  hackfleisch: {
    label: 'Hackfleisch für eine Bolognese',
    scope: 'Gilt für alle Gerichte mit Hackfleisch.',
    standardGrams: 125,
    step: 5,
  },
  fleisch: {
    label: 'Poulet für ein Geschnetzeltes',
    scope: 'Auch für Rind und Schwein, am Stück oder geschnetzelt.',
    standardGrams: 125,
    step: 5,
  },
  fisch: {
    label: 'Lachs für ein Ofengericht',
    scope: 'Auch für anderen Fisch und Crevetten.',
    standardGrams: 125,
    step: 5,
  },
} as const satisfies Record<ReferenceType, ReferenceDefinition>

/** All reference types in display order. */
export const REFERENCE_TYPE_ORDER = Object.keys(REFERENCE_TYPES) as ReferenceType[]

/** Limits for own values (the database only requires a positive value). */
export const REFERENCE_GRAMS_RANGE = { min: 10, max: 600 } as const

/**
 * Grams per portion for a reference type: the user's own value, otherwise the standard.
 * Null for a type this app version does not know yet (the recipe amount applies then).
 */
export function referenceGrams(type: ReferenceType, amounts: ReferenceAmounts = {}): number | null {
  const own = amounts[type]
  if (own !== undefined && own > 0) return own
  const definition: ReferenceDefinition | undefined = REFERENCE_TYPES[type]
  return definition ? definition.standardGrams : null
}
