import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { BasketIcon, CheckIcon, PotIcon } from '../components/icons'
import { PortionStepper, RecipeCardBody } from '../components/recipe'
import { Button, Card, ErrorState, LoadingState, Notice, PageHeader } from '../components/ui'
import { MAX_PORTIONS, MIN_PORTIONS, useMealPlan, useUpdatePortions, type MealPlan } from '../data/plans'
import { useRatings, type RatingEntry } from '../data/ratings'
import { useRecipeMap, type Recipe } from '../data/recipes'
import { useReferenceAmounts, useUserSettings, type ReferenceAmounts, type UserSettings } from '../data/settings'
import { findFreshnessViolations, freshnessTipSubject } from '../lib/allocation'
import { WEEKDAY_LONG } from '../lib/constants'
import { recipeNutritionPerPortion, roundNutrition } from '../lib/nutrition'
import type { IsoDate } from '../lib/types'
import { dateOfWeekday, formatShortDate, formatWeekRange, getPlanningWeekStart, parseIsoDate } from '../lib/week'

export function WeekPage() {
  const [weekStart] = useState(() => getPlanningWeekStart())
  const plan = useMealPlan(weekStart)
  const recipes = useRecipeMap()
  const settings = useUserSettings()
  const references = useReferenceAmounts()
  const ratings = useRatings()

  const header = <PageHeader title="Woche" subtitle={formatWeekRange(weekStart)} />

  if (plan.isPending || recipes.isPending || settings.isPending || references.isPending) {
    return (
      <>
        {header}
        <LoadingState />
      </>
    )
  }

  const error = plan.error ?? recipes.error ?? settings.error ?? references.error
  if (error || !recipes.data || !settings.data || !references.data) {
    return (
      <>
        {header}
        <ErrorState
          error={error}
          onRetry={() => {
            void plan.refetch()
            void recipes.refetch()
            void settings.refetch()
          }}
        />
      </>
    )
  }

  return (
    <>
      {header}
      {plan.data ? (
        <PlanView
          plan={plan.data}
          weekStart={weekStart}
          recipes={recipes.data}
          settings={settings.data}
          references={references.data}
          ratings={ratings.data}
        />
      ) : (
        <EmptyWeek />
      )}
    </>
  )
}

function EmptyWeek() {
  const navigate = useNavigate()
  return (
    <Card className="flex flex-col items-start gap-4">
      <div>
        <h2 className="text-xl font-extrabold">Noch kein Plan für diese Woche</h2>
        <p className="mt-2 text-ink-muted">
          Wähle aus den neuen Rezepten aus, was du kochen willst. Die Tage und die Einkaufsliste erledigt die App.
        </p>
      </div>
      <Button variant="primary" block onClick={() => navigate('/woche/planen')}>
        Rezepte für diese Woche auswählen
      </Button>
    </Card>
  )
}

function PlanView({
  plan,
  weekStart,
  recipes,
  settings,
  references,
  ratings,
}: {
  plan: MealPlan
  weekStart: IsoDate
  recipes: Map<string, Recipe>
  settings: UserSettings
  references: ReferenceAmounts
  ratings: Map<string, RatingEntry> | undefined
}) {
  const navigate = useNavigate()
  const updatePortions = useUpdatePortions(weekStart)
  const violations = findFreshnessViolations(
    plan.items.map((item) => ({ recipeId: item.recipe_id, day: item.day })),
    recipes,
    settings.shopping_day,
  )
  const shoppingDate = dateOfWeekday(weekStart, settings.shopping_day)

  return (
    <div className="flex flex-col gap-5">
      {violations.map((violation) => {
        const recipe = recipes.get(violation.recipeId)
        if (!recipe) return null
        return (
          <Notice key={violation.recipeId} tone="warning" title="Haltbarkeit beachten">
            «{recipe.title}» ist am {WEEKDAY_LONG[violation.day]} geplant, {violation.daysAfterShopping} Tage nach dem
            Einkauf. Tipp: {freshnessTipSubject(recipe.protein_source)} einfrieren oder erst kurz vorher kaufen.
          </Notice>
        )
      })}

      <Link
        to="/einkauf"
        className="flex min-h-14 items-center gap-3 rounded-3xl bg-primary px-5 py-4 text-on-primary transition active:scale-[0.99]"
      >
        <span className="flex size-10 items-center justify-center rounded-full bg-accent text-on-accent">
          <BasketIcon className="size-5" />
        </span>
        <span className="flex-1">
          <span className="block font-bold">Einkaufsliste</span>
          <span className="block text-sm opacity-80">
            Einkauf am {WEEKDAY_LONG[settings.shopping_day]} {formatShortDate(shoppingDate)}
          </span>
        </span>
        <span aria-hidden="true" className="text-xl">
          ›
        </span>
      </Link>

      <ol className="flex flex-col gap-5">
        {plan.items.map((item) => {
          const recipe = recipes.get(item.recipe_id)
          if (!recipe) return null
          const protein = roundNutrition(recipeNutritionPerPortion(recipe, item.portions, references).perPortion).protein
          // Cooked this week = rated since the start of the plan week (a rating sets cooked_at).
          const cookedAt = ratings?.get(recipe.id)?.cooked_at
          const cooked = cookedAt ? new Date(cookedAt) >= parseIsoDate(weekStart) : false
          return (
            <li key={item.id}>
              <div className="mb-2 flex items-center justify-between gap-3 px-1">
                <h2 className="text-sm font-bold tracking-wide text-ink-muted uppercase">
                  {WEEKDAY_LONG[item.day]} {formatShortDate(dateOfWeekday(weekStart, item.day))}
                </h2>
                {cooked && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-on-accent">
                    <CheckIcon className="size-3.5" strokeWidth={3} />
                    Gekocht
                  </span>
                )}
              </div>
              <div className="rounded-3xl bg-card p-3 shadow-sm ring-1 ring-line">
                <Link
                  to={`/rezepte/${recipe.id}?portionen=${item.portions}`}
                  className="block rounded-2xl transition active:scale-[0.99]"
                >
                  <RecipeCardBody recipe={recipe} protein={protein} />
                </Link>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
                  <Link
                    to={`/kochen/${recipe.id}?portionen=${item.portions}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-4 text-sm font-bold text-on-accent transition active:scale-95"
                  >
                    <PotIcon className="size-5" />
                    Kochen
                  </Link>
                  <PortionStepper
                    value={item.portions}
                    min={MIN_PORTIONS}
                    max={MAX_PORTIONS}
                    onChange={(portions) => updatePortions.mutate({ itemId: item.id, portions })}
                  />
                </div>
              </div>
            </li>
          )
        })}
      </ol>

      {updatePortions.isError && (
        <Notice tone="warning" title="Portionen nicht gespeichert">
          Prüfe deine Verbindung und versuche es nochmals.
        </Notice>
      )}

      <Button variant="secondary" onClick={() => navigate('/woche/planen')}>
        Auswahl ändern
      </Button>
    </div>
  )
}
