import type { Category, Freshness, ProteinSource, Rating, SideType, Unit, Weekday } from './types'

/** Rule 1 (hard): `frisch` recipes at most this many days after the shopping day. See docs/SPEC.md. */
export const FRESH_MAX_DAYS_AFTER_SHOPPING = 2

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

/** Rating options in display order (M3). A rating also marks the recipe as cooked. */
export const RATING_OPTIONS: readonly { value: Rating; label: string; emoji: string }[] = [
  { value: 'nie_wieder', label: 'Nie wieder', emoji: '👎' },
  { value: 'gut', label: 'Gut', emoji: '👍' },
  { value: 'favorit', label: 'Favorit', emoji: '❤️' },
]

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
