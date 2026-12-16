import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { ChevronLeftIcon, ClockIcon } from '../components/icons'
import { SelectableRecipeCard, ToggleChip } from '../components/recipe'
import { Button, ErrorState, LoadingState, Notice, PageHeader } from '../components/ui'
import { useMealPlan, useSaveMealPlan, type MealPlan } from '../data/plans'
import { useRatings, type RatingEntry } from '../data/ratings'
import { useRecipeMap, type Recipe } from '../data/recipes'
import { useReferenceAmounts, useUserSettings, type ReferenceAmounts, type UserSettings } from '../data/settings'
import { useWeeklySuggestions, type WeeklySuggestions } from '../data/suggestions'
import { allocate } from '../lib/allocation'
import { WEEKDAYS, WEEKDAY_LONG, WEEKDAY_SHORT } from '../lib/constants'
import { recipeNutritionPerPortion, roundNutrition } from '../lib/nutrition'
import { weeklyOffer } from '../lib/suggestions'
import type { IsoDate, Weekday } from '../lib/types'
import {
  formatShortDate,
  formatWeekRange,
  getPlanningWeekStart,
  isoWeekNumber,
  parseIsoDate,
  shiftWeek,
} from '../lib/week'

export function PlanWizardPage() {
  const [weekStart] = useState(() => getPlanningWeekStart())
  const suggestions = useWeeklySuggestions(weekStart)
  const recipes = useRecipeMap()
  const settings = useUserSettings()
  const references = useReferenceAmounts()
  const plan = useMealPlan(weekStart)
  const ratings = useRatings()
  // 👑 recipes rest in the week after they were planned.
  const previousPlan = useMealPlan(shiftWeek(weekStart, -1))

  const queries = [suggestions, recipes, settings, references, plan, ratings, previousPlan]
  if (queries.some((q) => q.isPending)) {
    return (
      <>
        <PageHeader title="Rezepte wählen" />
        <LoadingState />
      </>
    )
  }

  const error = queries.find((q) => q.error)?.error
  if (
    error ||
    !suggestions.data ||
    !recipes.data ||
    !settings.data ||
    !references.data ||
    !ratings.data ||
    plan.data === undefined ||
    previousPlan.data === undefined
  ) {
    return (
      <>
        <PageHeader title="Rezepte wählen" />
        <ErrorState error={error} onRetry={() => queries.forEach((q) => void q.refetch())} />
      </>
    )
  }

  return (
    <PlanWizard
      weekStart={weekStart}
      suggestions={suggestions.data}
      recipes={recipes.data}
      settings={settings.data}
      references={references.data}
      existingPlan={plan.data}
      ratings={ratings.data}
      previousWeekIds={new Set((previousPlan.data?.items ?? []).map((i) => i.recipe_id))}
    />
  )
}

type Step = 'recipes' | 'days'

function toggle<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}

function PlanWizard({
  weekStart,
  suggestions,
  recipes,
  settings,
  references,
  existingPlan,
  ratings,
  previousWeekIds,
}: {
  weekStart: IsoDate
  suggestions: WeeklySuggestions
  recipes: Map<string, Recipe>
  settings: UserSettings
  references: ReferenceAmounts
  existingPlan: MealPlan | null
  ratings: Map<string, RatingEntry>
  previousWeekIds: ReadonlySet<string>
}) {
  const navigate = useNavigate()
  const save = useSaveMealPlan(weekStart)

  const offer = weeklyOffer({ curatedIds: suggestions.recipeIds, allIds: [...recipes.keys()], ratings, previousWeekIds })
  // Recipes already in the plan stay visible (and selected), even if a rule would hide them now.
  const plannedIds = [...new Set((existingPlan?.items ?? []).map((i) => i.recipe_id))].filter((id) => recipes.has(id))
  const offered = new Set([...offer.suggested, ...offer.favourites])
  const toRecipes = (ids: string[]) =>
    ids.flatMap((id) => {
      const recipe = recipes.get(id)
      return recipe ? [recipe] : []
    })
  const suggested = toRecipes([...offer.suggested, ...plannedIds.filter((id) => !offered.has(id))])
  const favourites = toRecipes(offer.favourites)

  const [step, setStep] = useState<Step>('recipes')
  const [selected, setSelected] = useState<string[]>(plannedIds)
  // Decided every week: empty for a new plan, the days of the plan when it is changed.
  const [cookingDays, setCookingDays] = useState<Weekday[]>(() =>
    existingPlan ? [...new Set(existingPlan.items.map((i) => i.day))] : [],
  )
  const [shortDays, setShortDays] = useState<Weekday[]>([])

  const activeShortDays = shortDays.filter((d) => cookingDays.includes(d))
  const sortedCookingDays = [...cookingDays].sort((a, b) => a - b)
  const missingDays = Math.max(0, selected.length - cookingDays.length)
  const moreThanWeekdays = selected.length > WEEKDAYS.length

  function goTo(next: Step) {
    setStep(next)
    window.scrollTo({ top: 0 })
  }

  async function createPlan() {
    const chosen = selected.flatMap((id) => {
      const recipe = recipes.get(id)
      return recipe ? [recipe] : []
    })
    const result = allocate({
      recipes: chosen,
      cookingDays,
      shoppingDay: settings.shopping_day,
      shortDays: activeShortDays,
    })
    if (result.status !== 'ok') return

    // Keep portions the user already changed for a recipe; otherwise use the default.
    const previousPortions = new Map((existingPlan?.items ?? []).map((i) => [i.recipe_id, i.portions]))
    await save.mutateAsync(
      result.assignments.map((a) => ({
        recipe_id: a.recipeId,
        day: a.day,
        portions: previousPortions.get(a.recipeId) ?? settings.default_portions,
      })),
    )
    navigate('/woche', { replace: true })
  }

  if (step === 'recipes') {
    return (
      <>
        <BackLink to="/woche" label="Woche" />
        <PageHeader
          title="Rezepte wählen"
          subtitle={`Woche ${isoWeekNumber(weekStart)} · ${formatWeekRange(weekStart)}`}
        />

        {suggestions.isFallback && suggestions.weekStart && (
          <div className="mb-4">
            <Notice title="Noch keine neuen Rezepte">
              Für diese Woche gibt es noch keine Vorschläge. Du siehst die Rezepte der Woche ab{' '}
              {formatShortDate(parseIsoDate(suggestions.weekStart))}.
            </Notice>
          </div>
        )}

        {suggested.length === 0 && favourites.length === 0 ? (
          <Notice title="Keine Rezepte gefunden">Sobald neue Rezepte veröffentlicht sind, erscheinen sie hier.</Notice>
        ) : (
          <div className="flex flex-col gap-6">
            {[
              { title: favourites.length > 0 ? 'Diese Woche' : null, list: suggested },
              { title: '👑 Crème de la Crème', list: favourites },
            ]
              .filter((group) => group.list.length > 0)
              .map((group) => (
                <section key={group.title ?? 'suggested'}>
                  {group.title && (
                    <h2 className="mb-2 px-1 text-sm font-bold tracking-wide text-ink-muted uppercase">{group.title}</h2>
                  )}
                  <ul className="grid gap-4 sm:grid-cols-2">
                    {group.list.map((recipe) => (
                      <li key={recipe.id}>
                        <SelectableRecipeCard
                          recipe={recipe}
                          protein={
                            roundNutrition(
                              recipeNutritionPerPortion(recipe, settings.default_portions, references).perPortion,
                            ).protein
                          }
                          selected={selected.includes(recipe.id)}
                          onToggle={() => setSelected((list) => toggle(list, recipe.id))}
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
          </div>
        )}

        <StickyActions>
          <span className="text-sm font-semibold" aria-live="polite">
            {selected.length === 0 ? 'Nichts gewählt' : `${selected.length} gewählt`}
          </span>
          <Button onClick={() => goTo('days')} disabled={selected.length === 0}>
            Weiter
          </Button>
        </StickyActions>
      </>
    )
  }

  return (
    <>
      <BackLink onClick={() => goTo('recipes')} label="Rezepte" />
      <PageHeader
        title="Kochtage"
        subtitle={
          settings.shopping_day === null
            ? `Woche ${isoWeekNumber(weekStart)} · ${formatWeekRange(weekStart)}`
            : `Einkauf am ${WEEKDAY_LONG[settings.shopping_day]}`
        }
      />

      <section aria-labelledby="cooking-days" className="mb-7">
        <h2 id="cooking-days" className="font-bold">
          An welchen Tagen kochst du?
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Wähle mindestens {selected.length} {selected.length === 1 ? 'Tag' : 'Tage'}, einen pro Rezept.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {WEEKDAYS.map((day) => (
            <ToggleChip
              key={day}
              pressed={cookingDays.includes(day)}
              onToggle={() => setCookingDays((days) => toggle(days, day))}
              label={WEEKDAY_LONG[day]}
            >
              {WEEKDAY_SHORT[day]}
            </ToggleChip>
          ))}
        </div>
      </section>

      <section aria-labelledby="short-days" className="mb-7">
        <h2 id="short-days" className="font-bold">
          Wo hast du wenig Zeit?
        </h2>
        <p className="mt-1 text-sm text-ink-muted">Dort landen die Rezepte mit der kürzesten Kochzeit.</p>
        {sortedCookingDays.length === 0 ? (
          <p className="mt-3 text-sm text-ink-muted">Wähle zuerst deine Kochtage.</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {sortedCookingDays.map((day) => (
              <ToggleChip
                key={day}
                tone="primary"
                pressed={activeShortDays.includes(day)}
                onToggle={() => setShortDays((days) => toggle(days, day))}
                label={`${WEEKDAY_LONG[day]}: wenig Zeit`}
              >
                <ClockIcon className="size-4" />
                {WEEKDAY_SHORT[day]}
              </ToggleChip>
            ))}
          </div>
        )}
      </section>

      {moreThanWeekdays && (
        <div className="mb-6">
          <Notice tone="warning" title="Mehr Rezepte als Wochentage">
            <p>Du hast {selected.length} Rezepte gewählt, die Woche hat aber nur 7 Tage.</p>
            <Button variant="secondary" className="mt-3" onClick={() => goTo('recipes')}>
              Auswahl anpassen
            </Button>
          </Notice>
        </div>
      )}

      {save.isError && (
        <div className="mb-6">
          <Notice tone="warning" title="Plan nicht gespeichert">
            Prüfe deine Verbindung und versuche es nochmals.
          </Notice>
        </div>
      )}

      <StickyActions>
        <span className="text-sm font-semibold" aria-live="polite">
          {moreThanWeekdays
            ? 'Zu viele Rezepte'
            : missingDays > 0
              ? `Noch ${missingDays} ${missingDays === 1 ? 'Tag' : 'Tage'} wählen`
              : `${selected.length} ${selected.length === 1 ? 'Rezept' : 'Rezepte'} · ${cookingDays.length} ${
                  cookingDays.length === 1 ? 'Kochtag' : 'Kochtage'
                }`}
        </span>
        <Button
          onClick={() => void createPlan()}
          disabled={moreThanWeekdays || missingDays > 0 || cookingDays.length === 0 || save.isPending}
        >
          {save.isPending ? 'Wird erstellt …' : 'Plan erstellen'}
        </Button>
      </StickyActions>
    </>
  )
}

function BackLink({ to, onClick, label }: { to?: string; onClick?: () => void; label: string }) {
  const className = 'inline-flex min-h-11 items-center gap-1 pt-3 pr-3 text-sm font-semibold text-ink-muted'
  const content = (
    <>
      <ChevronLeftIcon className="size-5" />
      {label}
    </>
  )
  return to ? (
    <Link to={to} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  )
}

/** Action bar that sticks above the tab bar. */
function StickyActions({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-10 mt-6 -mx-1">
      <div className="flex items-center justify-between gap-3 rounded-3xl bg-card/95 p-2 pl-5 shadow-lg ring-1 ring-line backdrop-blur">
        {children}
      </div>
    </div>
  )
}
