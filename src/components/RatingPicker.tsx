import { RATING_OPTIONS } from '../lib/constants'
import type { Rating } from '../lib/types'

/** Three-way rating (nie wieder / gut / Favorit). Choosing one marks the recipe as cooked. */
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
            className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-2xl text-sm font-bold ring-1 transition active:scale-95 disabled:opacity-50 ${
              selected ? 'bg-accent text-on-accent ring-accent' : 'bg-card text-ink ring-line hover:bg-ink/5'
            }`}
          >
            <span className="text-2xl" aria-hidden="true">
              {option.emoji}
            </span>
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
