import { useId, useState } from 'react'
import { dailyShare, formatGrams, roundNutrition, type NutritionResult } from '../lib/nutrition'
import { recipeTagLabels } from '../lib/recipeTags'
import type { ProteinSource } from '../lib/types'
import { ChevronDownIcon } from './icons'
import { NutritionDetails } from './nutrition'
import { Chip } from './recipe'

type FactsRecipe = {
  active_minutes: number
  total_minutes: number
  protein_source: ProteinSource
  cuisine: string | null
  tags: readonly string[]
}

const tileClass = 'rounded-2xl p-4 max-[359px]:p-3'
const labelClass = 'text-xs font-bold tracking-wide uppercase'
const valueClass = 'mt-1 text-2xl leading-none font-extrabold tabular-nums'
const captionClass = 'text-xs font-semibold whitespace-nowrap max-[359px]:text-[0.65rem]'

/**
 * The recipe at a glance: protein and time side by side, three tags below. The whole protein
 * tile opens the full table «Nährwerte pro Portion» (with the BLV source note) underneath.
 */
export function RecipeFacts({
  recipe,
  nutrition,
  proteinTarget,
}: {
  recipe: FactsRecipe
  nutrition: NutritionResult
  proteinTarget: number
}) {
  const [open, setOpen] = useState(false)
  const detailsId = useId()
  const protein = roundNutrition(nutrition.perPortion).protein
  const share = dailyShare(nutrition.perPortion.protein, proteinTarget)

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-3xl bg-card p-3 shadow-sm ring-1 ring-line">
        <div className="grid grid-cols-2 gap-2">
          <div className={`relative bg-accent text-on-accent ${tileClass}`}>
            <dl>
              <dt className={labelClass}>Protein</dt>
              <dd className={valueClass}>{formatGrams(protein)}</dd>
              <dd className={`mt-1.5 ${captionClass}`}>{share} % Tagesbedarf</dd>
            </dl>
            {/* The ::after layer stretches the button over the whole tile. */}
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls={detailsId}
              className="mt-2 inline-flex items-center gap-0.5 text-xs font-bold after:absolute after:inset-0 after:rounded-2xl"
            >
              Details<span className="sr-only"> zu den Nährwerten</span>
              <ChevronDownIcon className={`size-4 transition ${open ? 'rotate-180' : ''}`} />
            </button>
          </div>

          <div className={`bg-surface ${tileClass}`}>
            <dl>
              <dt className={`${labelClass} text-ink-muted`}>Zeit</dt>
              <dd className={valueClass}>{recipe.active_minutes} Min</dd>
              <dd className={`mt-1.5 text-ink-muted ${captionClass}`}>aktiv</dd>
              <dd className={`mt-2 text-ink-muted ${captionClass}`}>{recipe.total_minutes} Min total</dd>
            </dl>
          </div>
        </div>

        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Merkmale">
          {recipeTagLabels(recipe).map((label) => (
            <li key={label}>
              <Chip>{label}</Chip>
            </li>
          ))}
        </ul>
      </div>

      <NutritionDetails id={detailsId} result={nutrition} hidden={!open} />
    </div>
  )
}
