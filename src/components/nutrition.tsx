import { useState } from 'react'
import { NUTRITION_SOURCE } from '../lib/constants'
import { dailyShare, formatGrams, roundNutrition, roundPortionGrams, type NutritionResult } from '../lib/nutrition'
import { formatNumber } from '../lib/units'
import { Card, SegmentedControl } from './ui'

type View = 'einfach' | 'detailliert'

const VIEW_OPTIONS: readonly { value: View; label: string }[] = [
  { value: 'einfach', label: 'Einfach' },
  { value: 'detailliert', label: 'Detailliert' },
]

const VIEW_STORAGE_KEY = 'menueplan.nutritionView'

/** The chosen view is a per-device convenience, so it lives in localStorage. */
function readView(): View {
  try {
    return localStorage.getItem(VIEW_STORAGE_KEY) === 'detailliert' ? 'detailliert' : 'einfach'
  } catch {
    return 'einfach'
  }
}

function storeView(view: View) {
  try {
    localStorage.setItem(VIEW_STORAGE_KEY, view)
  } catch {
    // Storage unavailable (private mode): the choice lasts until reload.
  }
}

/**
 * Nutrition per portion: protein (with share of the daily target) and energy (with portion weight)
 * as tiles, below either the macros (Einfach) or the full Swiss nutrition table (Detailliert).
 */
export function NutritionCard({ result, proteinTarget }: { result: NutritionResult; proteinTarget: number }) {
  const [view, setView] = useState<View>(readView)
  const values = roundNutrition(result.perPortion)
  const proteinShare = dailyShare(result.perPortion.protein, proteinTarget)
  const portionGrams = roundPortionGrams(result.gramsPerPortion)

  const rows: { label: string; value: string; sub?: boolean }[] =
    view === 'einfach'
      ? [
          { label: 'Fett', value: formatGrams(values.fat) },
          { label: 'Kohlenhydrate', value: formatGrams(values.carbs) },
        ]
      : [
          { label: 'Energie', value: `${formatNumber(values.kj)} kJ` },
          { label: 'Fett', value: formatGrams(values.fat) },
          { label: 'davon gesättigte Fettsäuren', value: formatGrams(values.saturatedFat), sub: true },
          { label: 'Kohlenhydrate', value: formatGrams(values.carbs) },
          { label: 'davon Zucker', value: formatGrams(values.sugar), sub: true },
          { label: 'Ballaststoffe', value: formatGrams(values.fiber) },
          { label: 'Salz', value: formatGrams(values.salt) },
        ]

  return (
    <Card>
      <h2 className="text-lg font-extrabold">Nährwerte pro Portion</h2>
      <div className="mt-3">
        <SegmentedControl
          label="Ansicht der Nährwerte"
          value={view}
          options={VIEW_OPTIONS}
          onChange={(next) => {
            setView(next)
            storeView(next)
          }}
        />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <StatTile
          label="Protein"
          value={formatGrams(values.protein)}
          caption={`${proteinShare} % vom Tagesbedarf`}
          highlight
        />
        <StatTile label="Energie" value={`${values.kcal} kcal`} caption={`${portionGrams} g pro Portion`} />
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

/** Required source note of the Swiss Food Composition Database (BLV). Values are approximate. */
function SourceNote({ sources, incomplete }: { sources: NutritionResult['sources']; incomplete: boolean }) {
  const total = sources.blv + sources.estimated
  return (
    <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-ink-muted">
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
