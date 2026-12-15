import { describe, expect, it } from 'vitest'
import { isNeverSuggested, weeklyOffer } from './suggestions'
import type { Rating } from './types'

const ratingsOf = (entries: Record<string, Rating>) =>
  new Map(Object.entries(entries).map(([id, rating]) => [id, { rating }]))

const allIds = ['a', 'b', 'c', 'd', 'e', 'f']

describe('weeklyOffer', () => {
  it('keeps the curated suggestions as they are without ratings', () => {
    expect(weeklyOffer({ curatedIds: ['c', 'a', 'b'], allIds, ratings: new Map(), previousWeekIds: new Set() })).toEqual({
      suggested: ['c', 'a', 'b'],
      favourites: [],
    })
  })

  it('never suggests 💩 recipes, neither curated nor anywhere else', () => {
    const offer = weeklyOffer({
      curatedIds: ['a', 'b', 'c'],
      allIds,
      ratings: ratingsOf({ b: 'nie_wieder', d: 'nie_wieder' }),
      previousWeekIds: new Set(),
    })
    expect(offer).toEqual({ suggested: ['a', 'c'], favourites: [] })
  })

  it('offers 👑 recipes every week on top of the curated ones, in catalogue order', () => {
    const offer = weeklyOffer({
      curatedIds: ['a', 'b'],
      allIds,
      ratings: ratingsOf({ f: 'favorit', d: 'favorit', a: 'favorit' }),
      previousWeekIds: new Set(),
    })
    // «a» is curated already, so it is not offered twice.
    expect(offer).toEqual({ suggested: ['a', 'b'], favourites: ['d', 'f'] })
  })

  it('rests a 👑 recipe in the week after it was planned, also when it is curated', () => {
    const offer = weeklyOffer({
      curatedIds: ['a', 'b'],
      allIds,
      ratings: ratingsOf({ a: 'favorit', d: 'favorit', e: 'favorit' }),
      previousWeekIds: new Set(['a', 'd']),
    })
    expect(offer).toEqual({ suggested: ['b'], favourites: ['e'] })
  })

  it('does not push 👌 recipes and lets them repeat when they are curated', () => {
    const offer = weeklyOffer({
      curatedIds: ['a'],
      allIds,
      ratings: ratingsOf({ a: 'gut', b: 'gut' }),
      previousWeekIds: new Set(['a']),
    })
    expect(offer).toEqual({ suggested: ['a'], favourites: [] })
  })

  it('ignores duplicate curated ids', () => {
    expect(weeklyOffer({ curatedIds: ['a', 'a'], allIds, ratings: new Map(), previousWeekIds: new Set() }).suggested).toEqual(['a'])
  })
})

describe('isNeverSuggested', () => {
  it('is true only for 💩', () => {
    const ratings = ratingsOf({ a: 'nie_wieder', b: 'gut', c: 'favorit' })
    expect(['a', 'b', 'c', 'x'].map((id) => isNeverSuggested(ratings, id))).toEqual([true, false, false, false])
  })
})
