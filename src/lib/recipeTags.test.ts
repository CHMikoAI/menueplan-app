import { describe, expect, it } from 'vitest'
import { recipeTagLabels } from './recipeTags'

describe('recipeTagLabels', () => {
  it('takes protein source, cuisine and the first tag', () => {
    expect(recipeTagLabels({ protein_source: 'fisch', cuisine: 'Europäisch', tags: ['ofen', 'glutenfrei'] })).toEqual([
      'Fisch',
      'Europäisch',
      'Ofen',
    ])
  })

  it('fills up with further tags when the cuisine is missing', () => {
    expect(recipeTagLabels({ protein_source: 'rind', cuisine: null, tags: ['scharf', 'glutenfrei'] })).toEqual([
      'Rind',
      'Scharf',
      'Glutenfrei',
    ])
    expect(recipeTagLabels({ protein_source: 'rind', cuisine: '  ', tags: ['scharf'] })).toEqual(['Rind', 'Scharf'])
  })

  it('skips duplicates regardless of case', () => {
    expect(recipeTagLabels({ protein_source: 'fisch', cuisine: 'Italienisch', tags: ['fisch', 'italienisch', 'pasta'] })).toEqual(
      ['Fisch', 'Italienisch', 'Pasta'],
    )
  })

  it('respects the maximum', () => {
    expect(recipeTagLabels({ protein_source: 'gefluegel', cuisine: 'Japanisch inspiriert', tags: ['bowl'] }, 2)).toEqual([
      'Geflügel',
      'Japanisch inspiriert',
    ])
  })
})
