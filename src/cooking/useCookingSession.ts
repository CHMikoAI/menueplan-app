import { useCallback, useEffect, useRef, useState } from 'react'
import type { Recipe } from '../data/recipes'
import { parseSession, sessionStorageKey, type CookingSession } from '../lib/cookingSession'
import {
  adjustTimer,
  createTimer,
  dismissTimer,
  pauseTimer,
  resetTimer,
  startTimer,
  tickTimer,
  type CookingTimer,
} from '../lib/timers'
import { startAlarm, stopAlarm, unlockAudio } from './alarm'

/** View 0 is the overview, views 1..n are the steps, n + 1 is the finish screen. */
function createTimers(recipe: Recipe): CookingTimer[] {
  return recipe.steps.flatMap((step, index) =>
    step.timer_seconds
      ? [createTimer(step.id, step.title ?? `Schritt ${index + 1}`, index + 1, step.timer_seconds * 1000)]
      : [],
  )
}

type InitialState = { view: number; portions: number; timers: CookingTimer[]; restored: boolean }

function loadInitialState(recipe: Recipe, initialPortions: number): InitialState {
  const fresh = createTimers(recipe)
  const now = Date.now()
  let raw: string | null
  try {
    raw = localStorage.getItem(sessionStorageKey(recipe.id))
  } catch {
    raw = null
  }
  const stored = parseSession(raw, recipe.id, now)
  const ids = new Set(fresh.map((t) => t.id))
  if (stored && stored.timers.length === fresh.length && stored.timers.every((t) => ids.has(t.id))) {
    return {
      view: Math.min(Math.max(0, stored.view), recipe.steps.length + 1),
      portions: stored.portions,
      timers: stored.timers.map((t) => tickTimer(t, now)),
      restored: stored.view > 0 || stored.timers.some((t) => t.status !== 'idle'),
    }
  }
  return { view: 0, portions: initialPortions, timers: fresh, restored: false }
}

export function useCookingSession(recipe: Recipe, initialPortions: number) {
  const storageKey = sessionStorageKey(recipe.id)
  const [initial] = useState(() => loadInitialState(recipe, initialPortions))
  const [view, setView] = useState(initial.view)
  const [portions, setPortions] = useState(initial.portions)
  const [timers, setTimers] = useState(initial.timers)
  const [now, setNow] = useState(() => Date.now())
  const [restored, setRestored] = useState(initial.restored)
  const cleared = useRef(false)

  const hasRunning = timers.some((t) => t.status === 'running')
  const hasRinging = timers.some((t) => t.status === 'ringing')

  // Clock: only ticks while a timer runs. Remaining time is always derived from the end time.
  useEffect(() => {
    if (!hasRunning) return
    const tick = () => {
      const t = Date.now()
      setNow(t)
      setTimers((list) => {
        const next = list.map((timer) => tickTimer(timer, t))
        return next.some((timer, i) => timer !== list[i]) ? next : list
      })
    }
    const interval = window.setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [hasRunning])

  useEffect(() => {
    if (hasRinging) startAlarm()
    else stopAlarm()
  }, [hasRinging])

  useEffect(() => () => stopAlarm(), [])

  // Persist the session, so a reload or a discarded tab continues where it stopped.
  useEffect(() => {
    if (cleared.current) return
    const session: CookingSession = { version: 1, recipeId: recipe.id, portions, view, timers, savedAt: Date.now() }
    try {
      localStorage.setItem(storageKey, JSON.stringify(session))
    } catch {
      // Storage can be unavailable (private mode); the session then lives in memory only.
    }
  }, [storageKey, recipe.id, portions, view, timers])

  const updateTimer = useCallback((id: string, change: (timer: CookingTimer, now: number) => CookingTimer) => {
    const t = Date.now()
    setNow(t)
    setTimers((list) => list.map((timer) => (timer.id === id ? change(timer, t) : timer)))
  }, [])

  return {
    view,
    setView,
    portions,
    setPortions,
    timers,
    now,
    restored,
    dismissRestored: () => setRestored(false),
    start: (id: string) => {
      unlockAudio()
      updateTimer(id, startTimer)
    },
    pause: (id: string) => updateTimer(id, pauseTimer),
    reset: (id: string) => updateTimer(id, (timer) => resetTimer(timer)),
    adjust: (id: string, deltaMs: number) => {
      unlockAudio()
      updateTimer(id, (timer, t) => adjustTimer(timer, deltaMs, t))
    },
    dismiss: (id: string) => updateTimer(id, (timer) => dismissTimer(timer)),
    restart: () => {
      setRestored(false)
      setView(0)
      setNow(Date.now())
      setTimers(createTimers(recipe))
    },
    /** Ends the session: alarm off, stored state removed. */
    finish: () => {
      cleared.current = true
      stopAlarm()
      try {
        localStorage.removeItem(storageKey)
      } catch {
        // ignore
      }
    },
  }
}
