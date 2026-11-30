import type { Category, Freshness, ProteinSource, Rating, SideType, StepAction, Unit, Weekday } from './types'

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
 * Rating options in display order. Stored values stay `nie_wieder` / `gut` / `favorit`;
 * the labels say how often the dish should come back. A rating also marks the recipe as cooked.
 */
export const RATING_OPTIONS: readonly {
  value: Rating
  emoji: string
  label: string
  hint: string
  saved: string
}[] = [
  { value: 'nie_wieder', emoji: '🙅', label: 'Einmal reicht', hint: 'Nicht wiederholen', saved: 'Notiert. Das kommt nicht wieder.' },
  { value: 'gut', emoji: '👍', label: 'Gerne wieder', hint: 'Ab und zu', saved: 'Notiert. Kommt ab und zu wieder.' },
  { value: 'favorit', emoji: '🔥', label: 'Auf Dauerschleife', hint: 'Regelmässig kochen', saved: 'Lieblingsgericht! Kommt regelmässig wieder.' },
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

/** Starting values (g per portion, uncooked) when a side dish reference is set for the first time. */
export const SIDE_TYPE_DEFAULT_GRAMS: Record<SideType, number> = {
  reis: 75,
  pasta: 90,
  quinoa: 70,
  kartoffeln: 250,
  couscous: 70,
}

export const SIDE_TYPE_LABELS: Record<SideType, string> = {
  reis: 'Reis',
  pasta: 'Pasta',
  quinoa: 'Quinoa',
  kartoffeln: 'Kartoffeln',
  couscous: 'Couscous',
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
