import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { BasketIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon, PotIcon } from '../components/icons'
import { RatingQuick } from '../components/RatingPicker'
import { PortionStepper, RecipeCardBody } from '../components/recipe'
import { Button, Card, ErrorState, LoadingState, Notice, PageHeader } from '../components/ui'
import { MAX_PORTIONS, MIN_PORTIONS, useMealPlan, useUpdatePortions, type MealPlan, type PlanItem } from '../data/plans'
import { useRateRecipe, useRatings, type RatingEntry } from '../data/ratings'
import { useRecipeMap, type Recipe } from '../data/recipes'
import { useReferenceAmounts, useUserSettings, type ReferenceAmounts, type UserSettings } from '../data/settings'
import { findFreshnessViolations, freshnessTipSubject } from '../lib/allocation'
import { ratingOption, WEEKDAY_LONG, WEEKDAY_SHORT, WEEKDAYS } from '../lib/constants'
import { recipeNutritionPerPortion, roundNutrition } from '../lib/nutrition'
import type { IsoDate, Weekday } from '../lib/types'
import {
  dateOfWeekday,
  dayStatus,
  formatWeekRange,
  getPlanningWeekStart,
  isInWeek,
  shiftWeek,
  toIsoDate,
  type DayStatus,
} from '../lib/week'

function scrollToDay(day: Weekday) {
  document.getElementById(`tag-${day}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export function WeekPage() {
  const [planningWeek] = useState(() => getPlanningWeekStart())
  const [weekStart, setWeekStart] = useState(planningWeek)
  const today = toIsoDate(new Date())
  const isPlanningWeek = weekStart === planningWeek

  const plan = useMealPlan(weekStart)
  const recipes = useRecipeMap()
  const settings = useUserSettings()
  const references = useReferenceAmounts()
  const ratings = useRatings()

  const header = (
    <PageHeader
      title="Woche"
      subtitle={isPlanningWeek ? formatWeekRange(weekStart) : `${formatWeekRange(weekStart)} · vergangen`}
      action={
        <div className="flex gap-1.5">
          <RoundButton label="Vorherige Woche" onClick={() => setWeekStart((w) => shiftWeek(w, -1))}>
            <ChevronLeftIcon className="size-5" />
          </RoundButton>
          <RoundButton
            label="Nächste Woche"
            disabled={isPlanningWeek}
            onClick={() => setWeekStart((w) => (w < planningWeek ? shiftWeek(w, 1) : w))}
          >
            <ChevronRightIcon className="size-5" />
          </RoundButton>
        </div>
      }
    />
  )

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

  const items = plan.data?.items ?? []

  return (
    <>
      {header}
      <WeekStrip weekStart={weekStart} items={items} today={today} />

      <div className="mt-5">
        {plan.data ? (
          <PlanView
            plan={plan.data}
            weekStart={weekStart}
            today={today}
            isPlanningWeek={isPlanningWeek}
            recipes={recipes.data}
            settings={settings.data}
            references={references.data}
            ratings={ratings.data}
          />
        ) : isPlanningWeek ? (
          <EmptyWeek />
        ) : (
          <Card>
            <p className="text-ink-muted">Für diese Woche gibt es keinen Plan.</p>
          </Card>
        )}
      </div>
    </>
  )
}

function RoundButton({
  label,
  onClick,
  disabled = false,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-11 items-center justify-center rounded-full bg-card ring-1 ring-line transition hover:bg-ink/5 active:scale-95 disabled:opacity-30"
    >
      {children}
    </button>
  )
}

/** Calendar strip Mo–So: today in lime, a dot for days with a dish. Tapping scrolls to the day. */
function WeekStrip({ weekStart, items, today }: { weekStart: IsoDate; items: PlanItem[]; today: IsoDate }) {
  const mealDays = new Set(items.map((i) => i.day))
  return (
    <ol className="grid grid-cols-7 gap-1 rounded-3xl bg-card p-1.5 shadow-sm ring-1 ring-line">
      {WEEKDAYS.map((day) => {
        const status = dayStatus(weekStart, day, today)
        const hasMeal = mealDays.has(day)
        return (
          <li key={day}>
            <button
              type="button"
              onClick={() => scrollToDay(day)}
              aria-label={`${WEEKDAY_LONG[day]}${hasMeal ? ', mit Gericht' : ''}`}
              className="flex w-full flex-col items-center gap-1 rounded-2xl py-1.5 transition hover:bg-ink/5"
            >
              <span className={`text-[0.7rem] font-bold uppercase ${status === 'past' ? 'text-ink-muted' : ''}`}>
                {WEEKDAY_SHORT[day]}
              </span>
              <span
                className={`flex size-8 items-center justify-center rounded-full text-sm font-extrabold tabular-nums ${
                  status === 'today' ? 'bg-accent text-on-accent' : status === 'past' ? 'text-ink-muted' : ''
                }`}
              >
                {dateOfWeekday(weekStart, day).getDate()}
              </span>
              <span className={`size-1.5 rounded-full ${hasMeal ? 'bg-primary' : 'bg-transparent'}`} aria-hidden="true" />
            </button>
          </li>
        )
      })}
    </ol>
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
  today,
  isPlanningWeek,
  recipes,
  settings,
  references,
  ratings,
}: {
  plan: MealPlan
  weekStart: IsoDate
  today: IsoDate
  isPlanningWeek: boolean
  recipes: Map<string, Recipe>
  settings: UserSettings
  references: ReferenceAmounts
  ratings: Map<string, RatingEntry> | undefined
}) {
  const navigate = useNavigate()
  const updatePortions = useUpdatePortions(weekStart)
  const violations = isPlanningWeek
    ? findFreshnessViolations(
        plan.items.map((item) => ({ recipeId: item.recipe_id, day: item.day })),
        recipes,
        settings.shopping_day,
      )
    : []
  const itemsByDay = new Map(plan.items.map((item) => [item.day, item]))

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

      <ol className="flex flex-col gap-3">
        {WEEKDAYS.map((day) => {
          const item = itemsByDay.get(day)
          const recipe = item ? recipes.get(item.recipe_id) : undefined
          const status = dayStatus(weekStart, day, today)
          const isShoppingDay = day === settings.shopping_day
          return (
            <li key={day} id={`tag-${day}`} className="grid scroll-mt-4 grid-cols-[3rem_1fr] gap-3">
              <DateBadge date={dateOfWeekday(weekStart, day)} day={day} status={status} />
              <div className="flex min-w-0 flex-col gap-2">
                {isShoppingDay && <ShoppingEvent active={isPlanningWeek} />}
                {item && recipe ? (
                  <MealCard
                    item={item}
                    recipe={recipe}
                    status={status}
                    weekStart={weekStart}
                    references={references}
                    rating={ratings?.get(recipe.id)}
                    onPortionsChange={(portions) => updatePortions.mutate({ itemId: item.id, portions })}
                  />
                ) : (
                  !isShoppingDay && <FreeDay />
                )}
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

      {isPlanningWeek && (
        <Button variant="secondary" onClick={() => navigate('/woche/planen')}>
          Auswahl ändern
        </Button>
      )}
    </div>
  )
}

function DateBadge({ date, day, status }: { date: Date; day: Weekday; status: DayStatus }) {
  const tone =
    status === 'today' ? 'bg-accent text-on-accent' : status === 'past' ? 'text-ink-muted' : 'text-ink'
  return (
    <div
      className={`flex h-14 flex-col items-center justify-center rounded-2xl ${tone}`}
      aria-label={`${WEEKDAY_LONG[day]} ${date.getDate()}.${date.getMonth() + 1}.${status === 'today' ? ', heute' : ''}`}
    >
      <span className="text-[0.7rem] font-bold tracking-wide uppercase">{WEEKDAY_SHORT[day]}</span>
      <span className="text-xl leading-none font-extrabold tabular-nums">{date.getDate()}</span>
    </div>
  )
}

function FreeDay() {
  return (
    <div className="flex min-h-14 items-center rounded-2xl border border-dashed border-ink/15 px-4 text-sm text-ink-muted">
      Frei
    </div>
  )
}

function ShoppingEvent({ active }: { active: boolean }) {
  const content = (
    <>
      <span className="flex size-8 items-center justify-center rounded-full bg-accent text-on-accent">
        <BasketIcon className="size-4" />
      </span>
      <span className="flex-1 font-bold">Einkaufen</span>
      {active && <span className="text-sm font-semibold opacity-80">Liste ›</span>}
    </>
  )
  const className = 'flex min-h-14 items-center gap-3 rounded-2xl bg-primary px-4 text-on-primary'
  return active ? (
    <Link to="/einkauf" className={`${className} transition active:scale-[0.99]`}>
      {content}
    </Link>
  ) : (
    <div className={`${className} opacity-60`}>{content}</div>
  )
}

function MealCard({
  item,
  recipe,
  status,
  weekStart,
  references,
  rating,
  onPortionsChange,
}: {
  item: PlanItem
  recipe: Recipe
  status: DayStatus
  weekStart: IsoDate
  references: ReferenceAmounts
  rating: RatingEntry | undefined
  onPortionsChange: (portions: number) => void
}) {
  const rate = useRateRecipe()
  const [justRated, setJustRated] = useState(false)
  const protein = roundNutrition(recipeNutritionPerPortion(recipe, item.portions, references).perPortion).protein
  // Cooked = rated during this week (a rating sets cooked_at).
  const cooked = rating ? isInWeek(rating.cooked_at, weekStart) : false
  const askForRating = !cooked && status !== 'future'

  return (
    <div className="rounded-3xl bg-card p-3 shadow-sm ring-1 ring-line">
      <Link
        to={`/rezepte/${recipe.id}?portionen=${item.portions}`}
        className="block rounded-2xl transition active:scale-[0.99]"
      >
        <RecipeCardBody recipe={recipe} protein={protein} />
      </Link>

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
        {cooked && rating ? (
          <span className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-4 text-sm font-bold text-on-accent">
            <CheckIcon className="size-4" strokeWidth={3} />
            Gekocht
            <span className={justRated ? 'animate-pop' : ''} aria-hidden="true">
              {ratingOption(rating.rating).emoji}
            </span>
            <span className="sr-only">{ratingOption(rating.rating).label}</span>
          </span>
        ) : (
          <Link
            to={`/kochen/${recipe.id}?portionen=${item.portions}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-4 text-sm font-bold text-on-accent transition active:scale-95"
          >
            <PotIcon className="size-5" />
            Kochen
          </Link>
        )}
        {!cooked && (
          <PortionStepper
            compact
            value={item.portions}
            min={MIN_PORTIONS}
            max={MAX_PORTIONS}
            onChange={onPortionsChange}
          />
        )}
      </div>

      {askForRating && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-surface py-1.5 pr-1.5 pl-4">
          <span className="text-sm font-bold">Wie war’s?</span>
          <RatingQuick
            disabled={rate.isPending}
            onChange={(value) => {
              setJustRated(true)
              rate.mutate({ recipeId: recipe.id, rating: value })
            }}
          />
        </div>
      )}
    </div>
  )
}
