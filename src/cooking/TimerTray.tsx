import { ClockIcon } from '../components/icons'
import { formatCountdown, remainingMs, type CookingTimer } from '../lib/timers'

/** Timers of other steps that are running, paused or ringing. Visible on every step. */
export function TimerTray({
  timers,
  now,
  currentView,
  onSelect,
  onDismiss,
}: {
  timers: CookingTimer[]
  now: number
  currentView: number
  onSelect: (stepIndex: number) => void
  onDismiss: (id: string) => void
}) {
  const visible = timers.filter(
    (t) => (t.status === 'running' || t.status === 'paused' || t.status === 'ringing') && t.stepIndex !== currentView,
  )
  if (visible.length === 0) return null

  return (
    <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Laufende Timer">
      {visible.map((timer) => (
        <li key={timer.id} className="shrink-0">
          {timer.status === 'ringing' ? (
            <button
              type="button"
              onClick={() => onDismiss(timer.id)}
              className="inline-flex min-h-11 animate-pulse items-center gap-2 rounded-full bg-alert px-4 text-sm font-bold text-ink"
            >
              <ClockIcon className="size-4" />
              {timer.label}: Zeit ist um · Stopp
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelect(timer.stepIndex)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold ${
                timer.status === 'running' ? 'bg-primary text-on-primary' : 'bg-card text-ink ring-1 ring-line'
              }`}
            >
              <ClockIcon className="size-4" />
              {timer.label}
              <span className="tabular-nums">{formatCountdown(remainingMs(timer, now))}</span>
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}
