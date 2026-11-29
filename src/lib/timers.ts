/**
 * Cooking timers (docs/SPEC.md, M3). A running timer stores its end time, so the
 * remaining time stays correct when the tab sleeps, the screen locks or the page reloads.
 * All functions are pure; the current time is passed in.
 */

export type TimerStatus = 'idle' | 'running' | 'paused' | 'ringing' | 'finished'

export type CookingTimer = {
  /** Stable id, the recipe step id. */
  id: string
  label: string
  /** View index of the step in the cooking mode (1 = first step). */
  stepIndex: number
  /** Planned duration; changed by adjustments before the start. */
  durationMs: number
  status: TimerStatus
  /** End time (epoch ms) while running or ringing. */
  endsAt: number | null
  /** Remaining time while idle or paused. */
  remainingMs: number
}

export const ONE_MINUTE = 60_000
const MAX_DURATION = 24 * 60 * ONE_MINUTE

const clamp = (ms: number) => Math.min(MAX_DURATION, Math.max(0, ms))

export function createTimer(id: string, label: string, stepIndex: number, durationMs: number): CookingTimer {
  const duration = clamp(durationMs)
  return { id, label, stepIndex, durationMs: duration, status: 'idle', endsAt: null, remainingMs: duration }
}

export function remainingMs(timer: CookingTimer, now: number): number {
  switch (timer.status) {
    case 'running':
      return Math.max(0, (timer.endsAt ?? now) - now)
    case 'ringing':
    case 'finished':
      return 0
    default:
      return timer.remainingMs
  }
}

/** Starts or resumes. A finished timer starts again with its full duration. */
export function startTimer(timer: CookingTimer, now: number): CookingTimer {
  if (timer.status === 'running' || timer.status === 'ringing') return timer
  const remaining = timer.status === 'finished' || timer.remainingMs <= 0 ? timer.durationMs : timer.remainingMs
  if (remaining <= 0) return timer
  return { ...timer, status: 'running', endsAt: now + remaining, remainingMs: remaining }
}

export function pauseTimer(timer: CookingTimer, now: number): CookingTimer {
  if (timer.status !== 'running') return timer
  return { ...timer, status: 'paused', endsAt: null, remainingMs: remainingMs(timer, now) }
}

export function resetTimer(timer: CookingTimer): CookingTimer {
  return { ...timer, status: 'idle', endsAt: null, remainingMs: timer.durationMs }
}

/**
 * Adds or removes time. Before the start this changes the planned duration.
 * On a ringing timer, adding time works as snooze.
 */
export function adjustTimer(timer: CookingTimer, deltaMs: number, now: number): CookingTimer {
  switch (timer.status) {
    case 'idle': {
      const duration = clamp(timer.durationMs + deltaMs)
      return { ...timer, durationMs: duration, remainingMs: duration }
    }
    case 'paused':
      return { ...timer, remainingMs: clamp(timer.remainingMs + deltaMs) }
    case 'running': {
      const endsAt = now + clamp((timer.endsAt ?? now) - now + deltaMs)
      return tickTimer({ ...timer, endsAt }, now)
    }
    case 'ringing':
    case 'finished':
      return deltaMs > 0 ? { ...timer, status: 'running', endsAt: now + clamp(deltaMs), remainingMs: clamp(deltaMs) } : timer
  }
}

/** Moves a running timer to `ringing` once its end time has passed. */
export function tickTimer(timer: CookingTimer, now: number): CookingTimer {
  if (timer.status === 'running' && (timer.endsAt ?? 0) <= now) {
    return { ...timer, status: 'ringing', remainingMs: 0 }
  }
  return timer
}

/** Stops the alarm of a ringing timer. */
export function dismissTimer(timer: CookingTimer): CookingTimer {
  if (timer.status !== 'ringing') return timer
  return { ...timer, status: 'finished', endsAt: null, remainingMs: 0 }
}

/** `12:00`, `0:05` or `1:05:00`. Seconds are rounded up, so 0:00 only shows when the time is over. */
export function formatCountdown(ms: number): string {
  const total = Math.ceil(Math.max(0, ms) / 1000)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = String(total % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`
}

/** Short label like `12 Min` or `45 Sek`. */
export function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000)
  if (seconds < 60) return `${seconds} Sek`
  const minutes = Math.round(seconds / 60)
  return `${minutes} Min`
}
