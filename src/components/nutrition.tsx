import { useState } from 'react'
import { NUTRITION_SOURCE } from '../lib/constants'
import { dailyShare, formatGrams, roundNutrition, roundPortionGrams, type NutritionResult } from '../lib/nutrition'
import { formatNumber } from '../lib/units'
import { ChevronDownIcon } from './icons'
import { Card } from './ui'

/**
 * Nutrition per portion, radically simple by default: protein (share of the daily target) and
 * energy (portion weight) as tiles, fat and carbohydrates below. A subtle button reveals the
 * full Swiss nutrition table and the source note.
 */
export function NutritionCard({ result, proteinTarget }: { result: NutritionResult; proteinTarget: number }) {
  const [detailed, setDetailed] = useState(false)
  const values = roundNutrition(result.perPortion)
  const proteinShare = dailyShare(result.perPortion.protein, proteinTarget)
  const portionGrams = roundPortionGrams(result.gramsPerPortion)

  const rows: { label: string; value: string; sub?: boolean }[] = detailed
    ? [
        { label: 'Energie', value: `${formatNumber(values.kj)} kJ` },
        { label: 'Fett', value: formatGrams(values.fat) },
        { label: 'davon gesättigte Fettsäuren', value: formatGrams(values.saturatedFat), sub: true },
        { label: 'Kohlenhydrate', value: formatGrams(values.carbs) },
        { label: 'davon Zucker', value: formatGrams(values.sugar), sub: true },
        { label: 'Ballaststoffe', value: formatGrams(values.fiber) },
        { label: 'Salz', value: formatGrams(values.salt) },
      ]
    : [
        { label: 'Fett', value: formatGrams(values.fat) },
        { label: 'Kohlenhydrate', value: formatGrams(values.carbs) },
      ]

  return (
    <Card>
      <h2 className="text-lg font-extrabold">Nährwerte pro Portion</h2>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <StatTile label="Protein" value={formatGrams(values.protein)} caption={`${proteinShare} % Tagesbedarf`} highlight />
        <StatTile label="Energie" value={`${values.kcal} kcal`} caption={`${portionGrams} g pro Portion`} />
      </dl>

      <table className="mt-3 w-full text-sm">
        <caption className="sr-only">Weitere Nährwerte pro Portion</caption>
        <tbody id="nutrition-rows" className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row.label}>
              <th
                scope="row"
                className={`py-2.5 text-left ${row.sub ? 'pl-4 font-normal text-ink-muted' : 'font-semibold'}`}
              >
                {row.label}
              </th>
              <td className={`py-2.5 text-right tabular-nums ${row.sub ? 'text-ink-muted' : 'font-bold'}`}>
                {row.value}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {detailed && <SourceNote sources={result.sources} incomplete={result.incomplete} />}

      <button
        type="button"
        onClick={() => setDetailed((d) => !d)}
        aria-expanded={detailed}
        aria-controls="nutrition-rows"
        className="-mb-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink-muted hover:text-ink"
      >
        {detailed ? 'Details ausblenden' : 'Details anzeigen'}
        <ChevronDownIcon className={`size-4 transition ${detailed ? 'rotate-180' : ''}`} />
      </button>
    </Card>
  )
}

function StatTile({
  label,
  value,
  caption,
  highlight = false,
}: {
  label: string
  value: string
  caption: string
  highlight?: boolean
}) {
  return (
    <div className={`rounded-2xl p-4 max-[359px]:p-3 ${highlight ? 'bg-accent text-on-accent' : 'bg-surface'}`}>
      <dt className={`text-xs font-bold tracking-wide uppercase ${highlight ? '' : 'text-ink-muted'}`}>{label}</dt>
      <dd className="mt-1 text-2xl leading-none font-extrabold tabular-nums">{value}</dd>
      <dd
        className={`mt-1.5 text-xs font-semibold whitespace-nowrap max-[359px]:text-[0.65rem] ${highlight ? '' : 'text-ink-muted'}`}
      >
        {caption}
      </dd>
    </div>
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
