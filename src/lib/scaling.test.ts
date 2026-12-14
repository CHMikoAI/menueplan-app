import { describe, expect, it } from 'vitest'
import { scaleLine, scaleLines, scaleLineShare, scaleStepLines } from './scaling'
import { formatQuantity, roundAmount } from './units'

describe('scaleLine', () => {
  it('scales proportionally to the portions', () => {
    expect(scaleLine({ amount: 400, unit: 'g', reference_type: null }, 3, 2)).toEqual({ amount: 600, unit: 'g' })
    expect(scaleLine({ amount: 260, unit: 'g', reference_type: null }, 1, 2)).toEqual({ amount: 130, unit: 'g' })
  })

  it('rounds grams and millilitres to 5 with a minimum of 5', () => {
    expect(scaleLine({ amount: 250, unit: 'g', reference_type: null }, 3, 2).amount).toBe(375)
    expect(scaleLine({ amount: 130, unit: 'g', reference_type: null }, 3, 2).amount).toBe(195)
    expect(scaleLine({ amount: 10, unit: 'g', reference_type: null }, 1, 2).amount).toBe(5)
    expect(scaleLine({ amount: 3, unit: 'g', reference_type: null }, 1, 2).amount).toBe(5)
    expect(scaleLine({ amount: 210, unit: 'ml', reference_type: null }, 1, 2).amount).toBe(105)
  })

  it('rounds pieces up to whole numbers', () => {
    expect(scaleLine({ amount: 1, unit: 'stk', reference_type: null }, 3, 2)).toEqual({ amount: 2, unit: 'stk' })
    expect(scaleLine({ amount: 4, unit: 'stk', reference_type: null }, 3, 2)).toEqual({ amount: 6, unit: 'stk' })
    expect(scaleLine({ amount: 1, unit: 'stk', reference_type: null }, 1, 2)).toEqual({ amount: 1, unit: 'stk' })
  })

  it('does not round up because of floating point noise', () => {
    // 0.7 * (3 / 0.7) is 3.0000000000000004 in floating point.
    expect(scaleLine({ amount: 0.7, unit: 'stk', reference_type: null }, 3, 0.7).amount).toBe(3)
  })

  it('rounds spoons to halves with a minimum of a half', () => {
    expect(scaleLine({ amount: 1, unit: 'el', reference_type: null }, 3, 2)).toEqual({ amount: 1.5, unit: 'el' })
    expect(scaleLine({ amount: 0.5, unit: 'tl', reference_type: null }, 1, 2)).toEqual({ amount: 0.5, unit: 'tl' })
    expect(scaleLine({ amount: 2, unit: 'el', reference_type: null }, 5, 2)).toEqual({ amount: 5, unit: 'el' })
  })

  it('converts kg and l to g and ml', () => {
    expect(scaleLine({ amount: 1, unit: 'kg', reference_type: null }, 1, 2)).toEqual({ amount: 500, unit: 'g' })
    expect(scaleLine({ amount: 0.5, unit: 'l', reference_type: null }, 3, 2)).toEqual({ amount: 750, unit: 'ml' })
  })

  it('uses the standard of the reference type instead of the recipe amount', () => {
    const line = { amount: 120, unit: 'g' as const, reference_type: 'reis' as const }
    expect(scaleLine(line, 2, 2)).toEqual({ amount: 150, unit: 'g' })
    expect(scaleLine(line, 3, 2)).toEqual({ amount: 225, unit: 'g' })
  })

  it('uses the own value instead of the standard', () => {
    const line = { amount: 120, unit: 'g' as const, reference_type: 'reis' as const }
    expect(scaleLine(line, 3, 2, { reis: 80 })).toEqual({ amount: 240, unit: 'g' })
    expect(scaleLine(line, 1, 2, { reis: 62 })).toEqual({ amount: 60, unit: 'g' })
  })

  it('ignores own values of other reference types', () => {
    const line = { amount: 120, unit: 'g' as const, reference_type: 'reis' as const }
    expect(scaleLine(line, 3, 2, { pasta_hauptgang: 140 })).toEqual({ amount: 225, unit: 'g' })
  })

  it('returns grams for reference lines measured in kg', () => {
    const line = { amount: 1, unit: 'kg' as const, reference_type: 'kartoffeln' as const }
    expect(scaleLine(line, 2, 2)).toEqual({ amount: 500, unit: 'g' })
  })

  it('falls back to the recipe amount for a reference type it does not know', () => {
    const line = { amount: 120, unit: 'g' as const, reference_type: 'unbekannt' as unknown as 'reis' }
    expect(scaleLine(line, 3, 2)).toEqual({ amount: 180, unit: 'g' })
  })

  it('keeps the line data next to the scaled quantity', () => {
    const [scaled] = scaleLines([{ amount: 2, unit: 'stk', reference_type: null, name: 'Zwiebeln' }], 4, 2)
    expect(scaled).toEqual({ amount: 2, unit: 'stk', reference_type: null, name: 'Zwiebeln', scaled: { amount: 4, unit: 'stk' } })
  })
})

describe('step amounts', () => {
  const oil = { id: 'oil', position: 6, amount: 2, unit: 'el' as const, reference_type: null }
  const salt = { id: 'salt', position: 8, amount: 2, unit: 'prise' as const, reference_type: null }
  const potatoes = { id: 'pot', position: 2, amount: 400, unit: 'g' as const, reference_type: 'kartoffeln' as const }

  it('scales the share of a line used in one step', () => {
    expect(scaleLineShare(oil, 0.75, 2, 2)).toEqual({ amount: 1.5, unit: 'el' })
    expect(scaleLineShare(oil, 0.25, 2, 2)).toEqual({ amount: 0.5, unit: 'el' })
    expect(scaleLineShare(salt, 0.5, 2, 2)).toEqual({ amount: 1, unit: 'prise' })
    // rounds after applying the share: 3 EL × 0.75 = 2.25 -> 2.5
    expect(scaleLineShare(oil, 0.75, 3, 2)).toEqual({ amount: 2.5, unit: 'el' })
  })

  it('uses reference amounts for shares of reference lines', () => {
    expect(scaleLineShare(potatoes, 1, 3, 2, { kartoffeln: 200 })).toEqual({ amount: 600, unit: 'g' })
    // standard 250 g × 2 portions × 0.5
    expect(scaleLineShare(potatoes, 0.5, 2, 2)).toEqual({ amount: 250, unit: 'g' })
  })

  it('returns the lines of a step in recipe order and skips unknown lines', () => {
    const lines = [oil, salt, potatoes]
    const step = scaleStepLines(
      [
        { recipe_ingredient_id: 'salt', share: 0.5 },
        { recipe_ingredient_id: 'oil', share: 0.75 },
        { recipe_ingredient_id: 'missing', share: 1 },
        { recipe_ingredient_id: 'pot', share: 1 },
      ],
      lines,
      2,
      2,
    )
    expect(step.map((l) => [l.id, l.scaled.amount])).toEqual([
      ['pot', 500], // standard 250 g × 2 portions

      ['oil', 1.5],
      ['salt', 1],
    ])
  })
})

describe('roundAmount', () => {
  it('returns 0 for non-positive amounts', () => {
    expect(roundAmount(0, 'g')).toBe(0)
    expect(roundAmount(-3, 'stk')).toBe(0)
  })
})

describe('formatQuantity', () => {
  it('formats metric amounts', () => {
    expect(formatQuantity({ amount: 400, unit: 'g' })).toBe('400 g')
    expect(formatQuantity({ amount: 1250, unit: 'g' })).toBe('1.25 kg')
    expect(formatQuantity({ amount: 1000, unit: 'ml' })).toBe('1 l')
    expect(formatQuantity({ amount: 250, unit: 'ml' })).toBe('250 ml')
  })

  it('formats spoons, pieces and pinches', () => {
    expect(formatQuantity({ amount: 1.5, unit: 'el' })).toBe('1½ EL')
    expect(formatQuantity({ amount: 0.5, unit: 'tl' })).toBe('½ TL')
    expect(formatQuantity({ amount: 3, unit: 'stk' })).toBe('3 Stk.')
    expect(formatQuantity({ amount: 1, unit: 'prise' })).toBe('1 Prise')
    expect(formatQuantity({ amount: 3, unit: 'prise' })).toBe('3 Prisen')
  })
})
