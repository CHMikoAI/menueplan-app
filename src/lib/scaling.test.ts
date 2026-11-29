import { describe, expect, it } from 'vitest'
import { scaleLine, scaleLines } from './scaling'
import { formatQuantity, roundAmount } from './units'

describe('scaleLine', () => {
  it('scales proportionally to the portions', () => {
    expect(scaleLine({ amount: 400, unit: 'g', side_type: null }, 3, 2)).toEqual({ amount: 600, unit: 'g' })
    expect(scaleLine({ amount: 260, unit: 'g', side_type: null }, 1, 2)).toEqual({ amount: 130, unit: 'g' })
  })

  it('rounds grams and millilitres to 5 with a minimum of 5', () => {
    expect(scaleLine({ amount: 250, unit: 'g', side_type: null }, 3, 2).amount).toBe(375)
    expect(scaleLine({ amount: 130, unit: 'g', side_type: null }, 3, 2).amount).toBe(195)
    expect(scaleLine({ amount: 10, unit: 'g', side_type: null }, 1, 2).amount).toBe(5)
    expect(scaleLine({ amount: 3, unit: 'g', side_type: null }, 1, 2).amount).toBe(5)
    expect(scaleLine({ amount: 210, unit: 'ml', side_type: null }, 1, 2).amount).toBe(105)
  })

  it('rounds pieces up to whole numbers', () => {
    expect(scaleLine({ amount: 1, unit: 'stk', side_type: null }, 3, 2)).toEqual({ amount: 2, unit: 'stk' })
    expect(scaleLine({ amount: 4, unit: 'stk', side_type: null }, 3, 2)).toEqual({ amount: 6, unit: 'stk' })
    expect(scaleLine({ amount: 1, unit: 'stk', side_type: null }, 1, 2)).toEqual({ amount: 1, unit: 'stk' })
  })

  it('does not round up because of floating point noise', () => {
    // 0.7 * (3 / 0.7) is 3.0000000000000004 in floating point.
    expect(scaleLine({ amount: 0.7, unit: 'stk', side_type: null }, 3, 0.7).amount).toBe(3)
  })

  it('rounds spoons to halves with a minimum of a half', () => {
    expect(scaleLine({ amount: 1, unit: 'el', side_type: null }, 3, 2)).toEqual({ amount: 1.5, unit: 'el' })
    expect(scaleLine({ amount: 0.5, unit: 'tl', side_type: null }, 1, 2)).toEqual({ amount: 0.5, unit: 'tl' })
    expect(scaleLine({ amount: 2, unit: 'el', side_type: null }, 5, 2)).toEqual({ amount: 5, unit: 'el' })
  })

  it('converts kg and l to g and ml', () => {
    expect(scaleLine({ amount: 1, unit: 'kg', side_type: null }, 1, 2)).toEqual({ amount: 500, unit: 'g' })
    expect(scaleLine({ amount: 0.5, unit: 'l', side_type: null }, 3, 2)).toEqual({ amount: 750, unit: 'ml' })
  })

  it('uses the user reference amount for side dishes', () => {
    const line = { amount: 150, unit: 'g' as const, side_type: 'reis' as const }
    expect(scaleLine(line, 3, 2, { reis: 80 })).toEqual({ amount: 240, unit: 'g' })
    expect(scaleLine(line, 1, 2, { reis: 62 })).toEqual({ amount: 60, unit: 'g' })
  })

  it('falls back to the scaled recipe value without a matching reference', () => {
    const line = { amount: 150, unit: 'g' as const, side_type: 'reis' as const }
    expect(scaleLine(line, 3, 2)).toEqual({ amount: 225, unit: 'g' })
    expect(scaleLine(line, 3, 2, { pasta: 100 })).toEqual({ amount: 225, unit: 'g' })
  })

  it('keeps the line data next to the scaled quantity', () => {
    const [scaled] = scaleLines([{ amount: 2, unit: 'stk', side_type: null, name: 'Zwiebeln' }], 4, 2)
    expect(scaled).toEqual({ amount: 2, unit: 'stk', side_type: null, name: 'Zwiebeln', scaled: { amount: 4, unit: 'stk' } })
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
