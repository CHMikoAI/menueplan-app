import type { ComponentProps } from 'react'
import { ScaledIngredientList } from '../components/recipe'

/** Bottom sheet with the scaled ingredients, reachable from every step. */
export function IngredientsSheet({
  open,
  onClose,
  portions,
  lines,
  pantryIds,
}: {
  open: boolean
  onClose: () => void
  portions: number
} & ComponentProps<typeof ScaledIngredientList>) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ingredients-sheet-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-surface px-4 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
      >
        <div className="mb-4 flex items-center justify-between gap-3 px-1">
          <h2 id="ingredients-sheet-title" className="text-xl font-extrabold">
            Zutaten <span className="text-base font-semibold text-ink-muted">· {portions} {portions === 1 ? 'Portion' : 'Portionen'}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-full px-4 font-bold ring-1 ring-line"
            autoFocus
          >
            Schliessen
          </button>
        </div>
        <ScaledIngredientList lines={lines} pantryIds={pantryIds} />
      </div>
    </div>
  )
}
