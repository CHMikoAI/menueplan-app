import { RATING_OPTIONS } from '../lib/constants'
import type { Rating } from '../lib/types'
import { CheckIcon } from './icons'

/**
 * Rating as three full-width rows (long labels like «Crème de la Crème» stay on one line down to
 * 320 px): emoji, the verdict and below it a small line on what it does to the suggestions.
 * Choosing one also marks the recipe as cooked. The emoji pops when selected, a small moment of fun.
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
    <div className="flex flex-col gap-2" role="group" aria-label="Bewertung">
      {RATING_OPTIONS.map((option) => {
        const selected = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`flex min-h-16 items-center gap-4 rounded-3xl px-4 py-3 text-left ring-1 transition active:scale-[0.98] disabled:opacity-50 ${
              selected ? 'bg-accent text-on-accent shadow-md ring-accent' : 'bg-card text-ink ring-line hover:bg-ink/5'
            }`}
          >
            <span
              key={selected ? 'on' : 'off'}
              className={`w-10 shrink-0 text-center text-3xl ${selected ? 'animate-pop' : ''}`}
              aria-hidden="true"
            >
              {option.emoji}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block leading-tight font-extrabold">{option.label}</span>
              <span className={`mt-0.5 block text-sm leading-tight ${selected ? '' : 'text-ink-muted'}`}>{option.effect}</span>
            </span>
            {selected && <CheckIcon className="size-5 shrink-0" strokeWidth={3} aria-hidden="true" />}
          </button>
        )
      })}
    </div>
  )
}
