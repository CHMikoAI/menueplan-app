import { describe, expect, it } from 'vitest'
import { parseSession, SESSION_MAX_AGE_MS, type CookingSession } from './cookingSession'
import {
  adjustTimer,
  createTimer,
  dismissTimer,
  formatCountdown,
  formatDuration,
  ONE_MINUTE,
  pauseTimer,
  remainingMs,
  resetTimer,
  startTimer,
  tickTimer,
} from './timers'

const T0 = 1_800_000_000_000
const twelveMinutes = 12 * ONE_MINUTE

describe('cooking timers', () => {
  it('computes the remaining time from the end time', () => {
    const running = startTimer(createTimer('s1', 'Reis', 1, twelveMinutes), T0)
    expect(running.status).toBe('running')
    expect(running.endsAt).toBe(T0 + twelveMinutes)
    expect(remainingMs(running, T0 + 5 * ONE_MINUTE)).toBe(7 * ONE_MINUTE)
  })

  it('stays correct after a long pause of the page (no drift)', () => {
    const running = startTimer(createTimer('s1', 'Reis', 1, twelveMinutes), T0)
    // e.g. the phone was locked for 20 minutes: the timer is due, not "paused".
    const later = tickTimer(running, T0 + 20 * ONE_MINUTE)
    expect(later.status).toBe('ringing')
    expect(remainingMs(later, T0 + 20 * ONE_MINUTE)).toBe(0)
  })

  it('pauses and resumes with the remaining time', () => {
    const running = startTimer(createTimer('s1', 'Reis', 1, twelveMinutes), T0)
    const paused = pauseTimer(running, T0 + 2 * ONE_MINUTE)
    expect(paused).toMatchObject({ status: 'paused', endsAt: null, remainingMs: 10 * ONE_MINUTE })
    expect(remainingMs(paused, T0 + 60 * ONE_MINUTE)).toBe(10 * ONE_MINUTE)
    const resumed = startTimer(paused, T0 + 5 * ONE_MINUTE)
    expect(resumed.endsAt).toBe(T0 + 15 * ONE_MINUTE)
  })

  it('adjusts the duration before the start', () => {
    const timer = adjustTimer(createTimer('s1', 'Reis', 1, twelveMinutes), ONE_MINUTE, T0)
    expect(timer).toMatchObject({ status: 'idle', durationMs: 13 * ONE_MINUTE, remainingMs: 13 * ONE_MINUTE })
    expect(adjustTimer(createTimer('s1', 'x', 1, 30_000), -ONE_MINUTE, T0).durationMs).toBe(0)
  })

  it('moves the end time of a running timer', () => {
    const running = startTimer(createTimer('s1', 'Reis', 1, twelveMinutes), T0)
    expect(adjustTimer(running, ONE_MINUTE, T0 + ONE_MINUTE).endsAt).toBe(T0 + 13 * ONE_MINUTE)
    expect(adjustTimer(running, -ONE_MINUTE, T0).endsAt).toBe(T0 + 11 * ONE_MINUTE)
  })

  it('rings when the time is reduced to zero', () => {
    const running = startTimer(createTimer('s1', 'Reis', 1, ONE_MINUTE), T0)
    const adjusted = adjustTimer(running, -2 * ONE_MINUTE, T0 + 10_000)
    expect(adjusted.status).toBe('ringing')
  })

  it('uses +1 min on a ringing timer as snooze', () => {
    const ringing = tickTimer(startTimer(createTimer('s1', 'Reis', 1, ONE_MINUTE), T0), T0 + ONE_MINUTE)
    const snoozed = adjustTimer(ringing, ONE_MINUTE, T0 + 90_000)
    expect(snoozed).toMatchObject({ status: 'running', endsAt: T0 + 150_000 })
  })

  it('dismisses, restarts and resets', () => {
    const ringing = tickTimer(startTimer(createTimer('s1', 'Reis', 1, ONE_MINUTE), T0), T0 + ONE_MINUTE)
    const finished = dismissTimer(ringing)
    expect(finished.status).toBe('finished')
    expect(startTimer(finished, T0 + 2 * ONE_MINUTE).endsAt).toBe(T0 + 3 * ONE_MINUTE)
    expect(resetTimer(finished)).toMatchObject({ status: 'idle', remainingMs: ONE_MINUTE })
  })

  it('does not start a timer without time and ignores invalid transitions', () => {
    const empty = createTimer('s1', 'x', 1, 0)
    expect(startTimer(empty, T0)).toBe(empty)
    const idle = createTimer('s1', 'x', 1, ONE_MINUTE)
    expect(pauseTimer(idle, T0)).toBe(idle)
    expect(dismissTimer(idle)).toBe(idle)
    expect(tickTimer(idle, T0 + 10 * ONE_MINUTE)).toBe(idle)
  })
})

describe('formatting', () => {
  it('formats countdowns and rounds seconds up', () => {
    expect(formatCountdown(twelveMinutes)).toBe('12:00')
    expect(formatCountdown(4_001)).toBe('0:05')
    expect(formatCountdown(0)).toBe('0:00')
    expect(formatCountdown(65 * ONE_MINUTE)).toBe('1:05:00')
  })

  it('formats durations', () => {
    expect(formatDuration(720_000)).toBe('12 Min')
    expect(formatDuration(45_000)).toBe('45 Sek')
  })
})

describe('parseSession', () => {
  const session: CookingSession = {
    version: 1,
    recipeId: 'r1',
    portions: 3,
    view: 2,
    timers: [startTimer(createTimer('s1', 'Reis', 1, twelveMinutes), T0)],
    savedAt: T0,
  }

  it('restores a valid session', () => {
    expect(parseSession(JSON.stringify(session), 'r1', T0 + ONE_MINUTE)).toEqual(session)
  })

  it('rejects other recipes, old sessions and broken data', () => {
    const raw = JSON.stringify(session)
    expect(parseSession(raw, 'r2', T0)).toBeNull()
    expect(parseSession(raw, 'r1', T0 + SESSION_MAX_AGE_MS + 1)).toBeNull()
    expect(parseSession('{not json', 'r1', T0)).toBeNull()
    expect(parseSession(null, 'r1', T0)).toBeNull()
    expect(parseSession(JSON.stringify({ ...session, timers: [{ id: 1 }] }), 'r1', T0)).toBeNull()
  })
})
