import { describe, expect, it } from 'vitest'
import { guessCategory, normalizeName, parseManualItem, type CategoryHint } from './manualItem'

describe('parseManualItem', () => {
  it.each([
    ['Milch 2 l', 'Milch', '2 l'],
    ['2 l Milch', 'Milch', '2 l'],
    ['2l Milch', 'Milch', '2 l'],
    ['Mehl 2kg', 'Mehl', '2 kg'],
    ['500g Hackfleisch', 'Hackfleisch', '500 g'],
    ['2,5 dl Rahm', 'Rahm', '2.5 dl'],
    ['Rahm 2.5 dl', 'Rahm', '2.5 dl'],
    ['Cola Zero 1.5 Liter', 'Cola Zero', '1.5 l'],
    ['Eier 6 Stück', 'Eier', '6 Stk.'],
    ['6 Eier', 'Eier', '6 Stk.'],
    ['Eier 6', 'Eier', '6 Stk.'],
    ['6 Eier Freiland', 'Eier Freiland', '6 Stk.'],
    ['2x Joghurt', 'Joghurt', '2 Stk.'],
    ['Joghurt 2x', 'Joghurt', '2 Stk.'],
    ['1 Bund Petersilie', 'Petersilie', '1 Bund'],
    ['Tomaten 2 dosen', 'Tomaten', '2 Dosen'],
    ['2 Gläser Pesto', 'Pesto', '2 Gläser'],
    ['Kaffee 2 Pkg.', 'Kaffee', '2 Pkg.'],
    ['½ Kürbis', 'Kürbis', '½ Stk.'],
    ['Milch, 2 l', 'Milch', '2 l'],
    ['  Milch   2   l ', 'Milch', '2 l'],
  ])('«%s» → %s · %s', (input, label, quantity) => {
    expect(parseManualItem(input)).toEqual({ label, quantity })
  })

  it.each([
    'Kaffee',
    'WC-Papier',
    'Vitamin D3',
    '3-Korn-Brot',
    'Pizza 4 Jahreszeiten',
    'Rivella 6x1.5 l',
    '2 kg',
    '2 3',
  ])('«%s» has no quantity', (input) => {
    expect(parseManualItem(input)).toEqual({ label: input, quantity: null })
  })

  it('trims and collapses spaces without a quantity', () => {
    expect(parseManualItem('  Bio   Milch ')).toEqual({ label: 'Bio Milch', quantity: null })
  })
})

describe('normalizeName', () => {
  it('treats umlauts, their spelled-out form and accents alike', () => {
    expect(normalizeName('Rüebli')).toBe(normalizeName('Ruebli'))
    expect(normalizeName('Crème fraîche')).toBe('creme fraiche')
    expect(normalizeName('WC-Papier')).toBe('wc papier')
  })
})

describe('guessCategory', () => {
  const ingredients: CategoryHint[] = [
    { name: 'Lachsfilet', category: 'fleisch_fisch' },
    { name: 'Crevetten, geschält (TK)', category: 'tiefkuehl' },
    { name: 'Gehackte Tomaten (Dose)', category: 'vorrat_trocken' },
    { name: 'Peperoni, rot', category: 'gemuese_fruechte' },
    { name: 'Vollkornpasta', category: 'vorrat_trocken' },
    { name: 'Blattspinat (TK)', category: 'tiefkuehl' },
  ]
  const guess = (label: string, own: CategoryHint[] = []) => guessCategory(label, own, ingredients)

  it.each([
    ['Milch', 'milch_eier'],
    ['Bio Vollmilch', 'milch_eier'],
    ['Rahm halbfett', 'milch_eier'],
    ['Frischkäse', 'milch_eier'],
    ['Crème fraîche', 'milch_eier'],
    ['Ei', 'milch_eier'],
    ['Rüebli', 'gemuese_fruechte'],
    ['Ruebli', 'gemuese_fruechte'],
    ['Granatapfel', 'gemuese_fruechte'],
    ['Tomaten', 'gemuese_fruechte'],
    ['Bratwurst', 'fleisch_fisch'],
    ['Toastbrot', 'brot_backwaren'],
    ['Basmatireis', 'vorrat_trocken'],
    ['Sonnenblumenöl', 'vorrat_trocken'],
    ['Erdnussbutter', 'vorrat_trocken'],
    ['Tiefkühlpizza', 'tiefkuehl'],
    ['Eis', 'tiefkuehl'],
    ['Zahnpasta', 'sonstiges'],
    ['WC-Papier', 'sonstiges'],
    ['Mineralwasser', 'sonstiges'],
    ['Sonnencreme', 'sonstiges'],
    ['Brei', 'sonstiges'],
    ['Geschenkpapier', 'sonstiges'],
    ['', 'sonstiges'],
  ])('«%s» → %s', (label, category) => {
    expect(guess(label)).toBe(category)
  })

  it('uses the ingredients of the recipes', () => {
    expect(guess('Peperoni')).toBe('gemuese_fruechte')
    expect(guess('Gehackte Tomaten')).toBe('vorrat_trocken')
    // Ingredient before keyword: the app's shrimp are frozen.
    expect(guess('Crevetten')).toBe('tiefkuehl')
    expect(guess('Lachs')).toBe('fleisch_fisch')
  })

  it('prefers what the user chose before for the same name', () => {
    const own: CategoryHint[] = [
      { name: 'kaffee', category: 'sonstiges' },
      { name: 'Kaffee', category: 'vorrat_trocken' },
    ]
    expect(guess('Kaffee')).toBe('vorrat_trocken')
    // Newest first: the first match wins.
    expect(guess('Kaffee', own)).toBe('sonstiges')
    expect(guess('Spinat', [{ name: 'Spinat', category: 'tiefkuehl' }])).toBe('tiefkuehl')
  })

  it('does not use own items for other names', () => {
    expect(guess('Kaffeerahm', [{ name: 'Kaffee', category: 'sonstiges' }])).toBe('milch_eier')
  })
})
