import type { Category, Freshness, ProteinSource, Rating, StepAction, Unit, Weekday } from './types'

/** Rule 1 (hard): `frisch` recipes at most this many days after the shopping day. See docs/SPEC.md. */
export const FRESH_MAX_DAYS_AFTER_SHOPPING = 2

/** Source of the nutrition values (attribution is required by the BLV terms of use). */
export const NUTRITION_SOURCE = {
  name: 'Schweizer Nährwertdatenbank',
  publisher: 'BLV',
  version: '7.1',
  url: 'https://naehrwertdaten.ch',
} as const

/** Display order of the shopping list sections. */
export const CATEGORY_ORDER: readonly Category[] = [
  'gemuese_fruechte',
  'fleisch_fisch',
  'milch_eier',
  'brot_backwaren',
  'vorrat_trocken',
  'tiefkuehl',
  'sonstiges',
]

export const CATEGORY_LABELS: Record<Category, string> = {
  gemuese_fruechte: 'Gemüse & Früchte',
  fleisch_fisch: 'Fleisch & Fisch',
  milch_eier: 'Milch & Eier',
  brot_backwaren: 'Brot & Backwaren',
  vorrat_trocken: 'Vorrat & Trocken',
  tiefkuehl: 'Tiefkühl',
  sonstiges: 'Sonstiges',
}

export const PROTEIN_SOURCE_LABELS: Record<ProteinSource, string> = {
  fisch: 'Fisch',
  gefluegel: 'Geflügel',
  rind: 'Rind',
  schwein: 'Schwein',
  huelsenfruechte: 'Hülsenfrüchte',
  eier_milch: 'Eier & Milch',
}

export const FRESHNESS_LABELS: Record<Freshness, string> = {
  frisch: 'Frisch',
  robust: 'Gut haltbar',
}

/**
 * Rating options in display order. Stored values stay `nie_wieder` / `gut` / `favorit`; the label
 * judges the dish, the effect line says how often it is suggested again (see `lib/suggestions`).
 * A rating also marks the recipe as cooked.
 */
export const RATING_OPTIONS: readonly {
  value: Rating
  emoji: string
  label: string
  effect: string
}[] = [
  { value: 'nie_wieder', emoji: '💩', label: 'Ungeniessbar', effect: 'Kommt nicht mehr' },
  { value: 'gut', emoji: '👌', label: 'Solid', effect: 'Kommt ab und zu' },
  { value: 'favorit', emoji: '👑', label: 'Crème de la Crème', effect: 'Kommt oft' },
]

export function ratingOption(value: Rating) {
  return RATING_OPTIONS.find((o) => o.value === value) ?? RATING_OPTIONS[1]!
}

export const STEP_ACTION_LABELS: Record<StepAction, string> = {
  ofen: 'Ofen',
  schneiden: 'Schneiden',
  braten: 'Braten',
  kochen: 'Kochen',
  mischen: 'Mischen',
  wuerzen: 'Würzen',
  auftauen: 'Auftauen',
  anrichten: 'Anrichten',
}

/** Emoji per step action, shown in the step tile like the protein emoji on the recipe tiles. */
export const STEP_ACTION_EMOJI: Record<StepAction, string> = {
  ofen: '🔥',
  schneiden: '🔪',
  braten: '🍳',
  kochen: '🍲',
  mischen: '🥣',
  wuerzen: '🧂',
  auftauen: '❄️',
  anrichten: '🍽️',
}

export const UNIT_LABELS: Record<Unit, string> = {
  g: 'g',
  kg: 'kg',
  ml: 'ml',
  l: 'l',
  stk: 'Stk.',
  el: 'EL',
  tl: 'TL',
  prise: 'Prise',
}

export const WEEKDAYS: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 7]

export const WEEKDAY_SHORT: Record<Weekday, string> = {
  1: 'Mo',
  2: 'Di',
  3: 'Mi',
  4: 'Do',
  5: 'Fr',
  6: 'Sa',
  7: 'So',
}

export const WEEKDAY_LONG: Record<Weekday, string> = {
  1: 'Montag',
  2: 'Dienstag',
  3: 'Mittwoch',
  4: 'Donnerstag',
  5: 'Freitag',
  6: 'Samstag',
  7: 'Sonntag',
}
