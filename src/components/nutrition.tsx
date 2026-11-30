import { NUTRITION_SOURCE } from '../lib/constants'
import { formatGrams, proteinEnergyShare, roundNutrition, type NutritionResult } from '../lib/nutrition'
import { formatNumber } from '../lib/units'
import { Card } from './ui'

/** Key nutrients per portion: protein and energy as tiles, the rest as a Swiss nutrition table. */
export function NutritionCard({ result }: { result: NutritionResult }) {
  const values = roundNutrition(result.perPortion)
  const share = proteinEnergyShare(result.perPortion)

  const rows: { label: string; value: string; sub?: boolean }[] = [
    { label: 'Fett', value: formatGrams(values.fat) },
    { label: 'davon gesättigte Fettsäuren', value: formatGrams(values.saturatedFat), sub: true },
    { label: 'Kohlenhydrate', value: formatGrams(values.carbs) },
    { label: 'davon Zucker', value: formatGrams(values.sugar), sub: true },
    { label: 'Nahrungsfasern', value: formatGrams(values.fiber) },
    { label: 'Salz', value: formatGrams(values.salt) },
  ]

  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-extrabold">Nährwerte pro Portion</h2>
        <span className="text-xs font-semibold text-ink-muted">Werte ca.</span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <StatTile label="Protein" value={formatGrams(values.protein)} caption={`${share} % der Energie`} highlight />
        <StatTile label="Energie" value={`${values.kcal} kcal`} caption={`${formatNumber(values.kj)} kJ`} />
      </dl>

      <table className="mt-4 w-full text-sm">
        <caption className="sr-only">Weitere Nährwerte pro Portion</caption>
        <tbody className="divide-y divide-line">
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

      <SourceNote sources={result.sources} incomplete={result.incomplete} />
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
    <div className={`rounded-2xl p-4 ${highlight ? 'bg-accent text-on-accent' : 'bg-surface'}`}>
      <dt className={`text-xs font-bold tracking-wide uppercase ${highlight ? '' : 'text-ink-muted'}`}>{label}</dt>
      <dd className="mt-1 text-2xl leading-none font-extrabold tabular-nums">{value}</dd>
      <dd className={`mt-1.5 text-xs font-semibold ${highlight ? '' : 'text-ink-muted'}`}>{caption}</dd>
    </div>
  )
}

/** Required source note of the Swiss Food Composition Database (BLV). */
function SourceNote({ sources, incomplete }: { sources: NutritionResult['sources']; incomplete: boolean }) {
  const total = sources.blv + sources.estimated
  return (
    <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-ink-muted">
      Quelle:{' '}
      <a href={NUTRITION_SOURCE.url} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">
        {NUTRITION_SOURCE.name}
      </a>
      , {NUTRITION_SOURCE.publisher} (Version {NUTRITION_SOURCE.version})
      {sources.estimated > 0
        ? `, für ${sources.blv} von ${total} Zutaten. Übrige Werte geschätzt.`
        : '.'}
      {incomplete && ' Einzelne Zutaten fehlen in der Berechnung.'}
    </p>
  )
}
