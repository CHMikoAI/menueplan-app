import { useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { ChevronLeftIcon, ClockIcon } from '../components/icons'
import { Chip, PortionStepper, RecipeTile } from '../components/recipe'
import { Card, ErrorState, LoadingState, PageHeader } from '../components/ui'
import { MAX_PORTIONS, MIN_PORTIONS } from '../data/plans'
import { useRecipeMap, type Recipe } from '../data/recipes'
import { usePantry, useReferenceAmounts, useUserSettings, type ReferenceAmounts } from '../data/settings'
import { FRESHNESS_LABELS, PROTEIN_SOURCE_LABELS } from '../lib/constants'
import { nutritionPerPortion, roundNutrition } from '../lib/nutrition'
import { scaleLines } from '../lib/scaling'
import { formatQuantity } from '../lib/units'

function parsePortions(value: string | null): number | null {
  const n = Number(value)
  return Number.isInteger(n) && n >= MIN_PORTIONS && n <= MAX_PORTIONS ? n : null
}

export function RecipeDetailPage() {
  const { id = '' } = useParams()
  const [searchParams] = useSearchParams()
  const recipes = useRecipeMap()
  const settings = useUserSettings()
  const references = useReferenceAmounts()
  const pantry = usePantry()

  const queries = [recipes, settings, references, pantry]
  if (queries.some((q) => q.isPending)) return <LoadingState />

  const error = queries.find((q) => q.error)?.error
  if (error || !recipes.data || !settings.data || !references.data || !pantry.data) {
    return <ErrorState error={error} onRetry={() => queries.forEach((q) => void q.refetch())} />
  }

  const recipe = recipes.data.get(id)
  if (!recipe) {
    return (
      <>
        <PageHeader title="Rezept nicht gefunden" />
        <Card>
          <p className="text-ink-muted">Dieses Rezept gibt es nicht (mehr).</p>
        </Card>
      </>
    )
  }

  return (
    <RecipeDetail
      key={recipe.id}
      recipe={recipe}
      initialPortions={parsePortions(searchParams.get('portionen')) ?? settings.data.default_portions}
      references={references.data}
      pantryIds={new Set(pantry.data.map((p) => p.ingredient_id))}
    />
  )
}

function RecipeDetail({
  recipe,
  initialPortions,
  references,
  pantryIds,
}: {
  recipe: Recipe
  initialPortions: number
  references: ReferenceAmounts
  pantryIds: ReadonlySet<string>
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const [portions, setPortions] = useState(initialPortions)

  const lines = scaleLines(recipe.lines, portions, recipe.base_portions, references)
  const nutrition = nutritionPerPortion(lines, portions)
  const values = roundNutrition(nutrition.perPortion)
  const isEstimate = recipe.lines.some((l) => l.ingredient.nutrition_source === 'schaetzung')

  function goBack() {
    // location.key is 'default' when the page was opened directly (no history to go back to).
    if (location.key !== 'default') navigate(-1)
    else navigate('/rezepte')
  }

  return (
    <article className="pb-4">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex min-h-11 items-center gap-1 pt-3 pr-3 text-sm font-semibold text-ink-muted"
      >
        <ChevronLeftIcon className="size-5" />
        Zurück
      </button>

      <RecipeTile recipe={recipe} className="mt-1 h-44 w-full rounded-3xl" emojiClassName="text-7xl" />

      <h1 className="mt-5 text-2xl leading-tight font-extrabold tracking-tight">{recipe.title}</h1>
      {recipe.description && <p className="mt-2 text-ink-muted">{recipe.description}</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        <Chip>
          <ClockIcon className="size-3.5" />
          {recipe.active_minutes} Min aktiv
        </Chip>
        <Chip>{recipe.total_minutes} Min total</Chip>
        <Chip>{PROTEIN_SOURCE_LABELS[recipe.protein_source]}</Chip>
        <Chip>{FRESHNESS_LABELS[recipe.freshness]}</Chip>
      </div>

      <Card className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Nährwerte pro Portion</h2>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <NutritionStat label="Protein" value={`ca. ${values.protein} g`} highlight />
          <NutritionStat label="Energie" value={`ca. ${values.kcal} kcal`} />
          <NutritionStat label="Kohlenhydrate" value={`ca. ${values.carbs} g`} />
          <NutritionStat label="Fett" value={`ca. ${values.fat} g`} />
        </dl>
        <p className="mt-3 text-xs text-ink-muted">
          Nahrungsfasern ca. {values.fiber} g.{' '}
          {isEstimate ? 'Alle Werte sind Schätzungen.' : 'Werte gerundet.'}
          {nutrition.incomplete && ' Einzelne Zutaten fehlen in der Berechnung.'}
        </p>
      </Card>

      <section className="mt-8" aria-labelledby="ingredients">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="ingredients" className="text-xl font-extrabold">
            Zutaten
          </h2>
          <PortionStepper value={portions} min={MIN_PORTIONS} max={MAX_PORTIONS} onChange={setPortions} />
        </div>
        <ul className="mt-4 divide-y divide-line rounded-3xl bg-card px-5 ring-1 ring-line">
          {lines.map((line) => (
            <li key={line.id} className="flex items-baseline gap-4 py-3">
              <span className="w-20 shrink-0 font-bold tabular-nums">{formatQuantity(line.scaled)}</span>
              <span className="min-w-0 flex-1">
                {line.ingredient.name}
                {line.note && <span className="text-ink-muted">, {line.note}</span>}
              </span>
              {pantryIds.has(line.ingredient_id) && (
                <span className="shrink-0 text-xs font-semibold text-ink-muted">Vorrat</span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8" aria-labelledby="steps">
        <h2 id="steps" className="text-xl font-extrabold">
          Zubereitung
        </h2>
        <ol className="mt-4 flex flex-col gap-4">
          {recipe.steps.map((step, index) => (
            <li key={step.id} className="flex gap-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-extrabold text-on-accent">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1 pt-1">
                {step.title && <h3 className="font-bold">{step.title}</h3>}
                <p className="mt-1 leading-relaxed">{step.content}</p>
                {step.timer_seconds && (
                  <p className="mt-2">
                    <Chip>
                      <ClockIcon className="size-3.5" />
                      {formatTimer(step.timer_seconds)}
                    </Chip>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </article>
  )
}

function NutritionStat({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-2xl p-3 ${highlight ? 'bg-accent text-on-accent' : 'bg-surface'}`}>
      <dt className={`text-xs font-semibold ${highlight ? '' : 'text-ink-muted'}`}>{label}</dt>
      <dd className="mt-0.5 text-lg font-extrabold tabular-nums">{value}</dd>
    </div>
  )
}

function formatTimer(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  return minutes >= 1 ? `${minutes} Min` : `${seconds} Sek`
}
