import type { IsoDate, Weekday } from './types'

/** ISO weekday (1 = Monday ... 7 = Sunday) of a local date. */
export function isoWeekday(date: Date): Weekday {
  return (((date.getDay() + 6) % 7) + 1) as Weekday
}

export function isWeekday(value: number): value is Weekday {
  return Number.isInteger(value) && value >= 1 && value <= 7
}

/** Local calendar date as `YYYY-MM-DD`. */
export function toIsoDate(date: Date): IsoDate {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Parses `YYYY-MM-DD` as a local date (midnight). */
export function parseIsoDate(value: IsoDate): Date {
  const [y, m, d] = value.split('-').map(Number)
  if (!y || !m || !d) throw new Error(`Invalid ISO date: ${value}`)
  return new Date(y, m - 1, d)
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  next.setDate(next.getDate() + days)
  return next
}

/**
 * Monday of the week that is being planned. Recipes are published on Sunday,
 * so from Sunday on the coming week is planned.
 */
export function getPlanningWeekStart(now: Date = new Date()): IsoDate {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const weekday = isoWeekday(today)
  const offset = weekday === 7 ? 1 : 1 - weekday
  return toIsoDate(addDays(today, offset))
}

/** Date of a weekday within the week starting at `weekStart` (a Monday). */
export function dateOfWeekday(weekStart: IsoDate, day: Weekday): Date {
  return addDays(parseIsoDate(weekStart), day - 1)
}

/** Short date label like `30.11.` */
export function formatShortDate(date: Date): string {
  return `${date.getDate()}.${date.getMonth() + 1}.`
}

/** Date label like `2.12.2026` */
export function formatDate(date: Date): string {
  return `${date.getDate()}.${date.getMonth() + 1}.${date.getFullYear()}`
}

/**
 * ISO 8601 week number (1–53) of the week starting at `weekStart`. A week belongs to the
 * year that contains its Thursday, so 28.12.2026 is week 53 and 4.1.2027 is week 1.
 */
export function isoWeekNumber(weekStart: IsoDate): number {
  const date = parseIsoDate(weekStart)
  const thursday = addDays(date, 4 - isoWeekday(date))
  const januaryFirst = new Date(thursday.getFullYear(), 0, 1)
  // Rounded because a day across a daylight saving switch has 23 or 25 hours.
  const dayOfYear = Math.round((thursday.getTime() - januaryFirst.getTime()) / 86_400_000)
  return Math.floor(dayOfYear / 7) + 1
}

/** Label like `30.11. – 6.12.` for the week starting at `weekStart`. */
export function formatWeekRange(weekStart: IsoDate): string {
  const start = parseIsoDate(weekStart)
  return `${formatShortDate(start)} – ${formatShortDate(addDays(start, 6))}`
}

/**
 * Days between the shopping day and a cooking day, counted forward in the
 * weekly cycle: shopping on Thursday, cooking on Monday = 4 days after.
 */
export function daysAfterShopping(day: Weekday, shoppingDay: Weekday): number {
  return (day - shoppingDay + 7) % 7
}

/** Monday `weeks` weeks before (negative) or after (positive) `weekStart`. */
export function shiftWeek(weekStart: IsoDate, weeks: number): IsoDate {
  return toIsoDate(addDays(parseIsoDate(weekStart), weeks * 7))
}

export type DayStatus = 'past' | 'today' | 'future'

/** Whether a weekday of the given week lies before, on or after `today` (ISO date). */
export function dayStatus(weekStart: IsoDate, day: Weekday, today: IsoDate): DayStatus {
  const date = toIsoDate(dateOfWeekday(weekStart, day))
  if (date === today) return 'today'
  return date < today ? 'past' : 'future'
}

/** True if the timestamp falls into the week starting at `weekStart` (local time). */
export function isInWeek(timestamp: string | Date, weekStart: IsoDate): boolean {
  const time = new Date(timestamp).getTime()
  const start = parseIsoDate(weekStart).getTime()
  const end = addDays(parseIsoDate(weekStart), 7).getTime()
  return time >= start && time < end
}
