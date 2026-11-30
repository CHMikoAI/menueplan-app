import { RATING_OPTIONS } from '../lib/constants'
import type { Rating } from '../lib/types'

/**
 * Rating cards: how often should the dish come back? Choosing one also marks the recipe as cooked.
 * The emoji pops when selected, to make rating a small moment of fun.
 */
export function RatingPicker({
  value,
  onChange,
  disabled = false,
}: {
  value: Rating | null
  onChange: (rating: Rating) => void
  disabled?: boolean
}) {
  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="Bewertung">
      {RATING_OPTIONS.map((option) => {
        const selected = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`flex min-h-28 flex-col items-center justify-center gap-1 rounded-3xl px-2 py-3 text-center ring-1 transition active:scale-95 disabled:opacity-50 ${
              selected ? 'bg-accent text-on-accent shadow-md ring-accent' : 'bg-card text-ink ring-line hover:bg-ink/5'
            }`}
          >
            <span key={selected ? 'on' : 'off'} className={`text-3xl ${selected ? 'animate-pop' : ''}`} aria-hidden="true">
              {option.emoji}
            </span>
            <span className="text-sm leading-tight font-extrabold">{option.label}</span>
            <span className={`text-xs leading-tight ${selected ? '' : 'text-ink-muted'}`}>{option.hint}</span>
          </button>
        )
      })}
    </div>
  )
}
