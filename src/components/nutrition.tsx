import { NUTRITION_SOURCE } from '../lib/constants'
import { formatGrams, roundNutrition, roundPortionGrams, type NutritionResult } from '../lib/nutrition'
import { formatNumber } from '../lib/units'
import { Card } from './ui'

/**
 * The full nutrition table per portion in the order of a Swiss label, with the portion weight
 * and the required source note. Opened from the protein tile of the recipe.
 */
export function NutritionDetails({ id, result, hidden = false }: { id: string; result: NutritionResult; hidden?: boolean }) {
  const values = roundNutrition(result.perPortion)
  const portionGrams = roundPortionGrams(result.gramsPerPortion)

  const rows: { label: string; value: string; extra?: string; sub?: boolean }[] = [
    { label: 'Energie', value: `${formatNumber(values.kcal)} kcal`, extra: `${formatNumber(values.kj)} kJ` },
    { label: 'Fett', value: formatGrams(values.fat) },
    { label: 'davon gesättigte Fettsäuren', value: formatGrams(values.saturatedFat), sub: true },
    { label: 'Kohlenhydrate', value: formatGrams(values.carbs) },
    { label: 'davon Zucker', value: formatGrams(values.sugar), sub: true },
    { label: 'Ballaststoffe', value: formatGrams(values.fiber) },
    { label: 'Protein', value: formatGrams(values.protein) },
    { label: 'Salz', value: formatGrams(values.salt) },
  ]

  return (
    <section id={id} hidden={hidden} aria-labelledby={`${id}-title`}>
      <Card>
        <h2 id={`${id}-title`} className="text-lg font-extrabold">
          Nährwerte pro Portion
        </h2>
        <p className="mt-0.5 text-sm text-ink-muted tabular-nums">Portion ca. {portionGrams} g</p>

        <table className="mt-2 w-full text-sm">
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.label}>
                <th
                  scope="row"
                  className={`py-2.5 text-left ${row.sub ? 'pl-4 font-normal text-ink-muted' : 'font-semibold'}`}
                >
                  {row.label}
                </th>
                <td className={`py-2.5 pl-3 text-right whitespace-nowrap tabular-nums ${row.sub ? 'text-ink-muted' : 'font-bold'}`}>
                  {row.value}
                  {row.extra && <span className="block text-xs font-normal text-ink-muted">{row.extra}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <SourceNote sources={result.sources} incomplete={result.incomplete} />
      </Card>
    </section>
  )
}

/** Required source note of the Swiss Food Composition Database (BLV). Values are approximate. */
function SourceNote({ sources, incomplete }: { sources: NutritionResult['sources']; incomplete: boolean }) {
  const total = sources.blv + sources.estimated
  return (
    <p className="mt-3 border-t border-line pt-3 text-xs leading-relaxed text-ink-muted">
      Ca.-Werte. Quelle:{' '}
      <a href={NUTRITION_SOURCE.url} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">
        {NUTRITION_SOURCE.name}
      </a>
      , {NUTRITION_SOURCE.publisher} (Version {NUTRITION_SOURCE.version})
      {sources.estimated > 0 ? `, für ${sources.blv} von ${total} Zutaten. Übrige Werte geschätzt.` : '.'}
      {incomplete && ' Einzelne Zutaten fehlen in der Berechnung.'}
    </p>
  )
}
