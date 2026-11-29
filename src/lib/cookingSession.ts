import type { CookingTimer, TimerStatus } from './timers'

/**
 * State of one cooking session, kept in localStorage so a reload or a discarded
 * Safari tab does not lose the current step or running timers.
 */
export type CookingSession = {
  version: 1
  recipeId: string
  portions: number
  view: number
  timers: CookingTimer[]
  savedAt: number
}

/** Sessions older than this are ignored. */
export const SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000

export function sessionStorageKey(recipeId: string): string {
  return `menueplan.cooking.${recipeId}`
}

const STATUSES: readonly TimerStatus[] = ['idle', 'running', 'paused', 'ringing', 'finished']

const isFiniteNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function isTimer(value: unknown): value is CookingTimer {
  if (typeof value !== 'object' || value === null) return false
  const t = value as Record<string, unknown>
  return (
    typeof t.id === 'string' &&
    typeof t.label === 'string' &&
    isFiniteNumber(t.stepIndex) &&
    isFiniteNumber(t.durationMs) &&
    isFiniteNumber(t.remainingMs) &&
    (t.endsAt === null || isFiniteNumber(t.endsAt)) &&
    STATUSES.includes(t.status as TimerStatus)
  )
}

/** Returns the stored session for this recipe, or null if missing, invalid or too old. */
export function parseSession(raw: string | null, recipeId: string, now: number): CookingSession | null {
  if (!raw) return null
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof data !== 'object' || data === null) return null
  const s = data as Record<string, unknown>
  if (s.version !== 1 || s.recipeId !== recipeId) return null
  if (!isFiniteNumber(s.savedAt) || now - s.savedAt > SESSION_MAX_AGE_MS) return null
  if (!isFiniteNumber(s.portions) || !isFiniteNumber(s.view)) return null
  if (!Array.isArray(s.timers) || !s.timers.every(isTimer)) return null
  return {
    version: 1,
    recipeId,
    portions: s.portions,
    view: s.view,
    timers: s.timers,
    savedAt: s.savedAt,
  }
}
