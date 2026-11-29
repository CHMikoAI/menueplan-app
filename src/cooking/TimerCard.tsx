import { useEffect, useRef } from 'react'
import { Button } from '../components/ui'
import { formatCountdown, ONE_MINUTE, remainingMs, type CookingTimer } from '../lib/timers'

export type TimerActions = {
  onStart: (id: string) => void
  onPause: (id: string) => void
  onReset: (id: string) => void
  onAdjust: (id: string, deltaMs: number) => void
  onDismiss: (id: string) => void
}

const STATUS_LABELS: Record<CookingTimer['status'], string> = {
  idle: 'Bereit',
  running: 'Läuft',
  paused: 'Pausiert',
  ringing: 'Zeit ist um',
  finished: 'Fertig',
}

/** Timer of the current step: prefilled, adjustable, start/pause/reset. */
export function TimerCard({ timer, now, ...actions }: { timer: CookingTimer; now: number } & TimerActions) {
  const remaining = remainingMs(timer, now)
  const alarmRef = useRef<HTMLDivElement>(null)
  const ringing = timer.status === 'ringing'

  // Bring the alarm into view when it starts ringing.
  useEffect(() => {
    if (ringing) alarmRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [ringing])

  if (ringing) {
    return (
      <div ref={alarmRef} role="alert" className="scroll-mb-28 rounded-3xl bg-alert p-5 text-ink shadow-lg">
        <p className="text-sm font-bold tracking-wide uppercase">Timer · {timer.label}</p>
        <p className="mt-1 text-4xl font-extrabold">Zeit ist um!</p>
        <div className="mt-4 flex gap-2">
          <Button variant="primary" className="flex-1" onClick={() => actions.onDismiss(timer.id)}>
            Stopp
          </Button>
          <Button variant="secondary" onClick={() => actions.onAdjust(timer.id, ONE_MINUTE)}>
            +1 Min
          </Button>
        </div>
      </div>
    )
  }

  const progress = timer.durationMs > 0 ? Math.min(1, Math.max(0, 1 - remaining / timer.durationMs)) : 0
  const main =
    timer.status === 'running'
      ? { label: 'Pause', variant: 'secondary' as const, onClick: () => actions.onPause(timer.id) }
      : {
          label: timer.status === 'paused' ? 'Weiter' : timer.status === 'finished' ? 'Nochmals' : 'Start',
          variant: 'accent' as const,
          onClick: () => actions.onStart(timer.id),
        }

  return (
    <div className="rounded-3xl bg-card p-5 shadow-sm ring-1 ring-line">
      <div className="flex items-center justify-between text-sm font-semibold text-ink-muted">
        <span>Timer</span>
        <span>{STATUS_LABELS[timer.status]}</span>
      </div>
      <p className="mt-1 text-center text-6xl font-extrabold tracking-tight tabular-nums" role="timer">
        {formatCountdown(timer.status === 'finished' ? timer.durationMs : remaining)}
      </p>
      {timer.status !== 'idle' && timer.status !== 'finished' && (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
          <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${progress * 100}%` }} />
        </div>
      )}
      <div className="mt-4 grid grid-cols-[auto_1fr_auto] gap-2">
        <Button
          variant="secondary"
          className="px-4"
          onClick={() => actions.onAdjust(timer.id, -ONE_MINUTE)}
          disabled={remaining <= ONE_MINUTE || timer.status === 'finished'}
          aria-label="1 Minute weniger"
        >
          −1 Min
        </Button>
        <Button variant={main.variant} onClick={main.onClick} disabled={timer.status === 'idle' && remaining <= 0}>
          {main.label}
        </Button>
        <Button
          variant="secondary"
          className="px-4"
          onClick={() => actions.onAdjust(timer.id, ONE_MINUTE)}
          aria-label="1 Minute mehr"
        >
          +1 Min
        </Button>
      </div>
      {timer.status !== 'idle' && (
        <div className="mt-2 text-center">
          <button
            type="button"
            onClick={() => actions.onReset(timer.id)}
            className="min-h-11 px-3 text-sm font-semibold text-ink-muted underline-offset-2 hover:underline"
          >
            Zurücksetzen
          </button>
        </div>
      )}
    </div>
  )
}
