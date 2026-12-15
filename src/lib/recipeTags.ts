import { PROTEIN_SOURCE_LABELS } from './constants'
import type { ProteinSource } from './types'

type TaggedRecipe = {
  protein_source: ProteinSource
  cuisine: string | null
  tags: readonly string[]
}

function capitalize(label: string): string {
  return label.charAt(0).toLocaleUpperCase('de-CH') + label.slice(1)
}

/**
 * Up to `max` short labels for a recipe, in this order: protein source, cuisine, then the
 * recipe tags. Empty values and duplicates (ignoring case) are skipped, tags are capitalised.
 */
export function recipeTagLabels(recipe: TaggedRecipe, max = 3): string[] {
  const candidates = [PROTEIN_SOURCE_LABELS[recipe.protein_source], recipe.cuisine, ...recipe.tags]
  const labels: string[] = []
  const seen = new Set<string>()
  for (const candidate of candidates) {
    if (labels.length >= max) break
    const label = candidate?.trim()
    if (!label) continue
    const key = label.toLocaleLowerCase('de-CH')
    if (seen.has(key)) continue
    seen.add(key)
    labels.push(capitalize(label))
  }
  return labels
}
