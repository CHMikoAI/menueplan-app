import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { ChevronLeftIcon, ClockIcon, PotIcon } from '../components/icons'
import { NoteEditor } from '../components/NoteEditor'
import { RatingPicker } from '../components/RatingPicker'
import { Chip, PortionStepper, RecipeTile, ScaledIngredientList } from '../components/recipe'
import { StepIcon, StepIngredientChips } from '../components/step'
import { Card, ErrorState, LoadingState, PageHeader } from '../components/ui'
import { useRecipeNotes } from '../data/notes'
import { MAX_PORTIONS, MIN_PORTIONS } from '../data/plans'
import { useRateRecipe, useRatings, type RatingEntry } from '../data/ratings'
import { useRecipeMap, type Recipe } from '../data/recipes'
import { usePantry, useReferenceAmounts, useUserSettings, type ReferenceAmounts } from '../data/settings'
import { FRESHNESS_LABELS, PROTEIN_SOURCE_LABELS, ratingOption } from '../lib/constants'
import { nutritionPerPortion, roundNutrition } from '../lib/nutrition'
import { scaleLines, scaleStepLines } from '../lib/scaling'
import { formatDuration } from '../lib/timers'
import { formatDate } from '../lib/week'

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
  const ratings = useRatings()
  const notes = useRecipeNotes()

  const queries = [recipes, settings, references, pantry, ratings, notes]
  if (queries.some((q) => q.isPending)) return <LoadingState />

  const error = queries.find((q) => q.error)?.error
  if (error || !recipes.data || !settings.data || !references.data || !pantry.data || !ratings.data || !notes.data) {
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
      rating={ratings.data.get(recipe.id) ?? null}
      note={notes.data.get(recipe.id) ?? ''}
    />
  )
}

function RecipeDetail({
  recipe,
  initialPortions,
  references,
  pantryIds,
  rating,
  note,
}: {
  recipe: Recipe
  initialPortions: number
  references: ReferenceAmounts
  pantryIds: ReadonlySet<string>
  rating: RatingEntry | null
  note: string
}) {
  const navigate = useNavigate()
  const rate = useRateRecipe()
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
        <div className="mt-4">
          <ScaledIngredientList lines={lines} pantryIds={pantryIds} />
        </div>
      </section>

      <section className="mt-8" aria-labelledby="steps">
        <h2 id="steps" className="text-xl font-extrabold">
          Zubereitung
        </h2>
        <ol className="mt-4 flex flex-col gap-3">
          {recipe.steps.map((step, index) => {
            const stepLines = scaleStepLines(step.ingredients, recipe.lines, portions, recipe.base_portions, references)
            return (
              <li key={step.id} className="flex gap-4 rounded-3xl bg-card p-4 ring-1 ring-line">
                <StepIcon action={step.action} number={index + 1} />
                <div className="min-w-0 flex-1">
                  <h3 className="leading-snug font-bold">{step.title ?? `Schritt ${index + 1}`}</h3>
                  <p className="mt-1 leading-relaxed">{step.content}</p>
                  {stepLines.length > 0 && (
                    <div className="mt-3">
                      <StepIngredientChips lines={stepLines} />
                    </div>
                  )}
                  {step.timer_seconds && (
                    <p className="mt-3">
                      <Chip>
                        <ClockIcon className="size-3.5" />
                        {formatDuration(step.timer_seconds * 1000)}
                      </Chip>
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="mt-10 flex flex-col gap-3" aria-labelledby="rating">
        <div>
          <h2 id="rating" className="text-xl font-extrabold">
            Wie oft darf’s das geben?
          </h2>
          <p className="mt-1 text-sm text-ink-muted">Deine Bewertung steuert, was wieder auf den Tisch kommt.</p>
        </div>
        <RatingPicker
          value={rating?.rating ?? null}
          disabled={rate.isPending}
          onChange={(value) => rate.mutate({ recipeId: recipe.id, rating: value })}
        />
        <p className="text-sm text-ink-muted" aria-live="polite">
          {rating
            ? `${ratingOption(rating.rating).saved} Zuletzt gekocht am ${formatDate(new Date(rating.cooked_at))}.`
            : 'Noch nicht gekocht. Eine Bewertung markiert das Rezept als gekocht.'}
        </p>
      </section>

      <section className="mt-8">
        <NoteEditor recipeId={recipe.id} initialNote={note} />
      </section>

      <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-10 mt-8">
        <Link
          to={`/kochen/${recipe.id}?portionen=${portions}`}
          className="flex min-h-14 items-center justify-center gap-2 rounded-3xl bg-primary px-5 text-lg font-bold text-on-primary shadow-lg transition active:scale-[0.99]"
        >
          <PotIcon className="size-6" />
          Jetzt kochen
        </Link>
      </div>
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
