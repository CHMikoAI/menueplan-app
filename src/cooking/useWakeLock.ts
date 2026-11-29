import { useEffect, useState } from 'react'

export type WakeLockState = 'active' | 'inactive' | 'unsupported'

/**
 * Keeps the screen on while the component is mounted (Screen Wake Lock API).
 * The browser releases the lock when the page is hidden, so it is requested again
 * when the page becomes visible.
 */
export function useWakeLock(): WakeLockState {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator
  const [state, setState] = useState<WakeLockState>(supported ? 'inactive' : 'unsupported')

  useEffect(() => {
    if (!supported) return
    let sentinel: WakeLockSentinel | null = null
    let cancelled = false

    const request = async () => {
      if (document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (cancelled) {
          void lock.release()
          return
        }
        sentinel = lock
        setState('active')
        lock.addEventListener('release', () => {
          if (!cancelled) setState('inactive')
        })
      } catch {
        if (!cancelled) setState('inactive')
      }
    }

    const onVisibilityChange = () => void request()
    void request()
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      void sentinel?.release().catch(() => undefined)
    }
  }, [supported])

  return state
}
