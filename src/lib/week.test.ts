import { describe, expect, it } from 'vitest'
import {
  addDays,
  dateOfWeekday,
  dayStatus,
  daysAfterShopping,
  isInWeek,
  shiftWeek,
  formatWeekRange,
  getPlanningWeekStart,
  isoWeekNumber,
  isoWeekday,
  parseIsoDate,
  toIsoDate,
} from './week'

describe('getPlanningWeekStart', () => {
  it('returns the Monday of the current week from Monday to Saturday', () => {
    expect(getPlanningWeekStart(new Date(2026, 10, 30))).toBe('2026-11-30') // Monday
    expect(getPlanningWeekStart(new Date(2026, 11, 2, 18, 30))).toBe('2026-11-30') // Wednesday evening
    expect(getPlanningWeekStart(new Date(2026, 11, 5, 23, 59))).toBe('2026-11-30') // Saturday
  })

  it('switches to the coming week on Sunday', () => {
    expect(getPlanningWeekStart(new Date(2026, 10, 29, 9, 0))).toBe('2026-11-30')
    expect(getPlanningWeekStart(new Date(2026, 11, 6))).toBe('2026-12-07')
  })

  it('handles month and year boundaries', () => {
    expect(getPlanningWeekStart(new Date(2027, 0, 1))).toBe('2026-12-28') // Friday
    expect(getPlanningWeekStart(new Date(2027, 0, 3))).toBe('2027-01-04') // Sunday
  })
})

describe('date helpers', () => {
  it('converts between Date and ISO strings', () => {
    expect(toIsoDate(parseIsoDate('2026-03-09'))).toBe('2026-03-09')
    expect(toIsoDate(addDays(parseIsoDate('2026-02-27'), 2))).toBe('2026-03-01')
  })

  it('computes ISO weekdays', () => {
    expect(isoWeekday(new Date(2026, 10, 30))).toBe(1)
    expect(isoWeekday(new Date(2026, 10, 29))).toBe(7)
  })

  it('finds the date of a weekday in a plan week', () => {
    expect(toIsoDate(dateOfWeekday('2026-11-30', 3))).toBe('2026-12-02')
    expect(toIsoDate(dateOfWeekday('2026-11-30', 7))).toBe('2026-12-06')
  })

  it('formats the week range', () => {
    expect(formatWeekRange('2026-11-30')).toBe('30.11. – 6.12.')
  })
})

describe('daysAfterShopping', () => {
  it('counts forward within the week', () => {
    expect(daysAfterShopping(1, 1)).toBe(0)
    expect(daysAfterShopping(3, 1)).toBe(2)
    expect(daysAfterShopping(5, 1)).toBe(4)
  })

  it('wraps around the weekly cycle', () => {
    expect(daysAfterShopping(1, 4)).toBe(4)
    expect(daysAfterShopping(3, 6)).toBe(4)
  })
})

describe('calendar helpers', () => {
  it('shifts weeks', () => {
    expect(shiftWeek('2026-11-30', -1)).toBe('2026-11-23')
    expect(shiftWeek('2026-12-28', 1)).toBe('2027-01-04')
  })

  it('tells past, today and future days apart', () => {
    expect(dayStatus('2026-11-30', 1, '2026-12-02')).toBe('past')
    expect(dayStatus('2026-11-30', 3, '2026-12-02')).toBe('today')
    expect(dayStatus('2026-11-30', 7, '2026-12-02')).toBe('future')
  })

  it('checks if a timestamp lies in a week', () => {
    expect(isInWeek(new Date(2026, 11, 2, 19, 30), '2026-11-30')).toBe(true)
    expect(isInWeek(new Date(2026, 11, 6, 23, 59), '2026-11-30')).toBe(true)
    expect(isInWeek(new Date(2026, 11, 7, 0, 0), '2026-11-30')).toBe(false)
    expect(isInWeek(new Date(2026, 10, 29, 23, 0), '2026-11-30')).toBe(false)
  })
})

describe('isoWeekNumber', () => {
  it('numbers weeks by their Thursday (ISO 8601)', () => {
    expect(isoWeekNumber('2026-12-14')).toBe(51)
    expect(isoWeekNumber('2026-01-05')).toBe(2) // 1.1.2026 is a Thursday, so week 1 starts on 29.12.2025
    expect(isoWeekNumber('2025-12-29')).toBe(1)
  })

  it('handles weeks 52 and 53 at the turn of the year', () => {
    expect(isoWeekNumber('2026-12-28')).toBe(53) // 2026 starts on a Thursday: 53 weeks
    expect(isoWeekNumber('2027-01-04')).toBe(1)
    expect(isoWeekNumber('2027-12-27')).toBe(52)
    expect(isoWeekNumber('2020-12-28')).toBe(53) // leap year starting on a Wednesday
  })

  it('is not thrown off by daylight saving time', () => {
    expect(isoWeekNumber('2026-03-23')).toBe(13) // week of the switch to summer time (29.3.)
    expect(isoWeekNumber('2026-03-30')).toBe(14)
    expect(isoWeekNumber('2026-10-26')).toBe(44) // week of the switch back (25.10. is a Sunday)
  })
})
