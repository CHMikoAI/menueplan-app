import type { Category } from './types'

/**
 * A manual shopping item as typed in one field: «Milch 2 l», «2 l Milch», «6 Eier», «2x Joghurt».
 * The quantity is kept as shown («2 l», «6 Stk.», «1 Bund»); it is only displayed, never added up.
 */
export type ManualItemInput = { label: string; quantity: string | null }

export const MANUAL_LABEL_MAX = 200
export const MANUAL_QUANTITY_MAX = 40

/** Metric units and pieces, shown in the app's spelling. */
const UNIT_ALIASES: Record<string, string> = {
  g: 'g',
  gr: 'g',
  gramm: 'g',
  kg: 'kg',
  kilo: 'kg',
  ml: 'ml',
  cl: 'cl',
  dl: 'dl',
  l: 'l',
  lt: 'l',
  liter: 'l',
  stk: 'Stk.',
  st: 'Stk.',
  stuck: 'Stk.',
  stueck: 'Stk.',
  x: 'Stk.',
  '×': 'Stk.',
  pkg: 'Pkg.',
  pck: 'Pck.',
  fl: 'Fl.',
}

/** Packaging words, shown as typed (capitalized): «1 Bund», «2 Dosen». Keys without umlauts. */
const PACKAGING = new Set(
  (
    'packung packungen pack packli paket pakete dose dosen buchse buchsen flasche flaschen bund becher glas ' +
    'glaser beutel sack sacke sackli tube tuben rolle rollen netz kopf kopfe tafel tafeln schale schalen wurfel ' +
    'kiste kisten harass tute tuten scheibe scheiben stange stangen zehe zehen knolle knollen portion portionen ' +
    'riegel karton kartons laib'
  ).split(' '),
)

const NUMBER = String.raw`(\d+(?:[.,]\d+)?|\d+\/\d+|[½¼¾])`
const LEADING = new RegExp(String.raw`^${NUMBER}(\s*)(.*)$`, 'u')
const UNIT_THEN_LABEL = /^([\p{L}×]+\.?)\s+(.+)$/u
const TRAILING = new RegExp(String.raw`^(.*\S)\s+${NUMBER}(?:\s*([\p{L}×]+\.?))?$`, 'u')

/** Splits the typed text into label and quantity. Without a recognizable quantity all of it is the label. */
export function parseManualItem(input: string): ManualItemInput {
  const text = input.trim().replace(/\s+/g, ' ')
  return parseLeading(text) ?? parseTrailing(text) ?? { label: text, quantity: null }
}

function parseLeading(text: string): ManualItemInput | null {
  const match = LEADING.exec(text)
  if (!match) return null
  const [, number = '', gap = '', rest = ''] = match
  // «2 kg Mehl», «2x Joghurt», «1 Bund Petersilie»
  const withUnit = UNIT_THEN_LABEL.exec(rest)
  if (withUnit) {
    const unit = unitLabel(withUnit[1] ?? '')
    const result = unit ? item(withUnit[2] ?? '', number, unit) : null
    if (result) return result
  }
  // «6 Eier»: a bare number counts pieces, but «2 kg» alone is no item, and «3-Korn-Brot» is a name.
  if (gap && rest && !unitLabel(rest)) return item(rest, number, 'Stk.')
  return null
}

function parseTrailing(text: string): ManualItemInput | null {
  const match = TRAILING.exec(text)
  if (!match) return null
  const [, label = '', number = '', unitToken] = match
  // «Eier 6», «Milch 2 l»; «Pizza 4 Jahreszeiten» keeps its name.
  if (unitToken === undefined) return item(label, number, 'Stk.')
  const unit = unitLabel(unitToken)
  return unit ? item(label, number, unit) : null
}

function item(label: string, number: string, unit: string): ManualItemInput | null {
  const clean = label.replace(/[\s,;:–-]+$/u, '').trim()
  // A label needs a letter: «2 3» is no item.
  if (!/\p{L}/u.test(clean)) return null
  return { label: clean, quantity: `${number.replace(',', '.')} ${unit}` }
}

function unitLabel(token: string): string | null {
  const bare = token.replace(/\.$/, '')
  const key = stripMarks(bare.toLowerCase())
  const alias = UNIT_ALIASES[key]
  if (alias) return alias
  if (PACKAGING.has(key)) return bare.charAt(0).toUpperCase() + bare.slice(1)
  return null
}

function stripMarks(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '')
}

/**
 * Lowercase, without accents and umlauts, «Rüebli» and «Ruebli» alike, punctuation as spaces.
 * Only for comparing names, never shown.
 */
export function normalizeName(text: string): string {
  return stripMarks(text.toLowerCase())
    .replace(/ae/g, 'a')
    .replace(/oe/g, 'o')
    .replace(/ue/g, 'u')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** A known name with its store area: an own earlier item or an ingredient of the recipes. */
export type CategoryHint = { name: string; category: Category }

/**
 * Common shopping words per store area, matched as a whole word or as the end of a compound
 * («Vollmilch» → «milch»). The longest match wins, so «Zahnpasta» beats «pasta». Words with «=»
 * only match as a whole word («ei» must not catch «Brei»). Written without umlauts (see `normalizeName`).
 */
const KEYWORDS: Record<Category, string> = {
  gemuese_fruechte:
    'apfel birne banane orange orangen mandarine mandarinen clementine zitrone zitronen limette limetten ' +
    'grapefruit traube trauben beeren kiwi mango ananas melone avocado pfirsich nektarine aprikose aprikosen ' +
    'zwetschgen kirschen feigen tomate tomaten gurke gurken salat rubli karotte karotten zwiebel zwiebeln ' +
    'knoblauch kartoffel kartoffeln peperoni zucchetti zucchini aubergine auberginen brokkoli broccoli ' +
    'blumenkohl kohl spinat lauch sellerie fenchel pilze champignons krauter petersilie basilikum schnittlauch ' +
    'koriander minze ingwer kurbis randen radieschen spargel rucola kresse chicoree gemuse fruchte obst',
  fleisch_fisch:
    'fleisch poulet brust huhn hahnchen rind schwein kalb lamm hack wurst wurstli cervelat schinken speck ' +
    'salami steak filet platzli geschnetzeltes aufschnitt lachs fisch forelle crevetten garnelen egli zander ' +
    'dorsch kabeljau',
  milch_eier:
    'milch joghurt jogurt yoghurt quark butter kase rahm mozzarella feta parmesan gruyere emmentaler ' +
    'appenzeller tilsiter raclette fondue mascarpone ricotta skyr =ei eier margarine tofu teig',
  brot_backwaren:
    'brot zopf gipfeli weggli brotchen toast baguette ciabatta focaccia tortilla tortillas wrap wraps pita ' +
    'croissant croissants kuchen',
  vorrat_trocken:
    'pasta spaghetti nudeln penne fusilli lasagne reis mehl zucker salz pfeffer =ol olivenol rapsol bratol ' +
    'sonnenblumenol essig kaffee =tee musli haferflocken konfiture honig nutella schokolade schoggi guetzli chips ' +
    'nusse mandeln linsen bohnen kichererbsen puree passata pelati dosentomaten bouillon gewurz curry paprika ' +
    'zimt senf ketchup mayonnaise mayo sauce thon couscous quinoa bulgur polenta griess backpulver hefe ' +
    'cornflakes popcorn oliven kapern essiggurken sirup kokosmilch erdnussbutter maizena mais',
  tiefkuehl: 'tiefkuhl =tk pizza glace =eis pommes frites fischstabli erbsen erbsli',
  sonstiges:
    'zahnpasta zahnburste papier folie seife shampoo duschgel =deo mittel waschpulver sacke batterien windeln ' +
    'servietten kerzen schwamm taschentucher wasser bier wein cola saft rivella futter blumen',
}

type Entry = { key: string; category: Category; wholeWordOnly: boolean }

const KEYWORD_ENTRIES: Entry[] = [
  ...(Object.entries(KEYWORDS) as [Category, string][]).flatMap(([category, words]) =>
    words.split(' ').map((word) => ({ key: word.replace(/^=/, ''), category, wholeWordOnly: word.startsWith('=') })),
  ),
  // Two words, so it only matches the whole name; «Creme» alone would catch «Sonnencreme».
  { key: 'creme fraiche', category: 'milch_eier', wholeWordOnly: true },
]

function score(word: string, entry: Entry): number {
  if (word === entry.key) return 100 + entry.key.length
  if (entry.wholeWordOnly) return 0
  // The typed word is a compound ending in the entry: «Vollmilch» → «milch».
  if (entry.key.length >= 4 && word.endsWith(entry.key)) return entry.key.length
  // The entry is a compound ending in the typed word: «Rahm» → «Vollrahm».
  if (word.length >= 4 && entry.key.endsWith(word)) return word.length
  return 0
}

/**
 * Store area for a new item. Own earlier items win (whatever the user chose last time for the
 * same name, `own` newest first), then the ingredients of the recipes and the keyword list, last
 * word first, because German names end in their noun («Bio Vollmilch», «Rahm halbfett» → «rahm»).
 * Without a match: «Sonstiges».
 */
export function guessCategory(
  label: string,
  own: readonly CategoryHint[],
  ingredients: readonly CategoryHint[],
): Category {
  const name = normalizeName(label)
  if (!name) return 'sonstiges'

  const ownMatch = own.find((hint) => normalizeName(hint.name) === name)
  if (ownMatch) return ownMatch.category

  // Ingredients by their name without details: «Peperoni, rot» → «peperoni».
  const entries: Entry[] = [
    ...ingredients.map((hint) => ({
      key: normalizeName(hint.name.split(/[,(]/)[0] ?? ''),
      category: hint.category,
      wholeWordOnly: false,
    })),
    ...KEYWORD_ENTRIES,
  ].filter((entry) => entry.key)

  const words = name.split(' ')
  for (const candidate of [name, ...words.reverse()]) {
    let best: Entry | null = null
    let bestScore = 0
    for (const entry of entries) {
      const s = score(candidate, entry)
      // Ties go to the first entry: ingredients before keywords.
      if (s > bestScore) {
        best = entry
        bestScore = s
      }
    }
    if (best) return best.category
  }
  return 'sonstiges'
}
