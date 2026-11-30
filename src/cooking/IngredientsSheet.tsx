import type { ComponentProps } from 'react'
import { ScaledIngredientList } from '../components/recipe'
import { Sheet } from '../components/ui'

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
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={
        <>
          Zutaten{' '}
          <span className="text-base font-semibold text-ink-muted">
            · {portions} {portions === 1 ? 'Portion' : 'Portionen'}
          </span>
        </>
      }
    >
      <ScaledIngredientList lines={lines} pantryIds={pantryIds} />
    </Sheet>
  )
}
