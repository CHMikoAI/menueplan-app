import { STEP_ACTION_EMOJI, STEP_ACTION_LABELS } from '../lib/constants'
import type { StepAction } from '../lib/types'
import { formatQuantity, type Quantity } from '../lib/units'

/**
 * Lime tile with the step's action as emoji (like the protein emoji on the recipe tiles) and the
 * step number. Without an action only the number shows.
 */
export function StepIcon({
  action,
  number,
  size = 'md',
}: {
  action: StepAction | null
  number: number
  size?: 'md' | 'lg'
}) {
  const box = size === 'lg' ? 'size-14' : 'size-11'
  return (
    <span className={`relative flex shrink-0 items-center justify-center rounded-2xl bg-accent text-on-accent ${box}`}>
      {action ? (
        <>
          <span className={`leading-none ${size === 'lg' ? 'text-3xl' : 'text-2xl'}`} aria-hidden="true">
            {STEP_ACTION_EMOJI[action]}
          </span>
          <span className="sr-only">{STEP_ACTION_LABELS[action]}</span>
          <span
            className="absolute -right-1.5 -bottom-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-[0.65rem] font-extrabold text-on-primary ring-2 ring-surface"
            aria-hidden="true"
          >
            {number}
          </span>
        </>
      ) : (
        <span className="font-extrabold">{number}</span>
      )}
    </span>
  )
}

type StepLine = { id: string; ingredient: { name: string }; scaled: Quantity }

/** Compact chips with the amounts a step needs (recipe detail). */
export function StepIngredientChips({ lines }: { lines: readonly StepLine[] }) {
  if (lines.length === 0) return null
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Zutaten für diesen Schritt">
      {lines.map((line) => (
        <li
          key={line.id}
          className="inline-flex items-baseline gap-1 rounded-full bg-surface px-2.5 py-1 text-sm ring-1 ring-line"
        >
          <span className="font-bold tabular-nums">{formatQuantity(line.scaled)}</span>
          <span>{line.ingredient.name}</span>
        </li>
      ))}
    </ul>
  )
}
