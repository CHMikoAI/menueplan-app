import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { BasketIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon, PotIcon } from '../components/icons'
import { RecipeRow } from '../components/recipe'
import { Button, Card, ErrorState, LoadingState, Notice, PageHeader, Sheet } from '../components/ui'
import { useAddPlanItem, useMealPlan, type MealPlan, type PlanItem } from '../data/plans'
import { useRatings, type RatingEntry } from '../data/ratings'
import { useRecipeMap, type Recipe } from '../data/recipes'
import { useReferenceAmounts, useUserSettings, type ReferenceAmounts, type UserSettings } from '../data/settings'
import { useWeeklySuggestions } from '../data/suggestions'
import { ratingOption, WEEKDAY_LONG, WEEKDAY_SHORT, WEEKDAYS } from '../lib/constants'
import { recipeNutritionPerPortion, roundNutrition } from '../lib/nutrition'
import { isNeverSuggested, weeklyOffer } from '../lib/suggestions'
import type { IsoDate, Weekday } from '../lib/types'
import {
  dateOfWeekday,
  dayStatus,
  formatShortDate,
  formatWeekRange,
  getPlanningWeekStart,
  isInWeek,
  isoWeekNumber,
  shiftWeek,
  toIsoDate,
  type DayStatus,
} from '../lib/week'

function scrollToDay(day: Weekday) {
  document.getElementById(`tag-${day}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function proteinFor(recipe: Recipe, portions: number, references: ReferenceAmounts): number {
  return roundNutrition(recipeNutritionPerPortion(recipe, portions, references).perPortion).protein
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
  const suggestions = useWeeklySuggestions(planningWeek)
  const previousPlan = useMealPlan(shiftWeek(planningWeek, -1))

  const header = (
    <PageHeader
      title={`Woche ${isoWeekNumber(weekStart)}`}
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
            suggestedIds={suggestions.data?.recipeIds ?? []}
            previousWeekIds={new Set((previousPlan.data?.items ?? []).map((i) => i.recipe_id))}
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

/**
 * Week strip in the style of the logo: forest background, a filled lime circle for every day
 * with a dish and an outlined circle for a free day. Tapping a day scrolls to its box.
 */
function WeekStrip({ weekStart, items, today }: { weekStart: IsoDate; items: PlanItem[]; today: IsoDate }) {
  const mealDays = new Set(items.map((i) => i.day))
  return (
    <ol className="grid grid-cols-7 gap-1 rounded-[1.75rem] bg-primary px-2 py-3 text-on-primary shadow-sm">
      {WEEKDAYS.map((day) => {
        const status = dayStatus(weekStart, day, today)
        const hasMeal = mealDays.has(day)
        return (
          <li key={day}>
            <button
              type="button"
              onClick={() => scrollToDay(day)}
              aria-label={`${WEEKDAY_LONG[day]}${status === 'today' ? ', heute' : ''}${hasMeal ? ', mit Gericht' : ', frei'}`}
              className="flex w-full flex-col items-center gap-1.5 rounded-2xl py-1 transition hover:bg-on-primary/10"
            >
              <span
                className={`text-[0.7rem] font-bold uppercase ${status === 'today' ? 'text-accent' : 'opacity-70'}`}
              >
                {WEEKDAY_SHORT[day]}
              </span>
              <span
                className={`flex size-9 items-center justify-center rounded-full text-sm font-extrabold tabular-nums ${
                  hasMeal ? 'bg-accent text-on-accent' : 'border-[3px] border-on-primary'
                } ${status === 'past' && !hasMeal ? 'opacity-50' : ''}`}
              >
                {dateOfWeekday(weekStart, day).getDate()}
              </span>
              <span
                className={`h-1 w-4 rounded-full ${status === 'today' ? 'bg-accent' : 'bg-transparent'}`}
                aria-hidden="true"
              />
            </button>
          </li>
        )
      })}
    </ol>
  )
}

/** The logo motif as a day marker: filled lime circle = dish planned, outlined circle = free. */
function DayMark({ filled }: { filled: boolean }) {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary" aria-hidden="true">
      <span className={`size-3.5 rounded-full ${filled ? 'bg-accent' : 'border-2 border-on-primary'}`} />
    </span>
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
  suggestedIds,
  previousWeekIds,
  settings,
  references,
  ratings = new Map(),
}: {
  plan: MealPlan
  weekStart: IsoDate
  today: IsoDate
  isPlanningWeek: boolean
  recipes: Map<string, Recipe>
  suggestedIds: string[]
  previousWeekIds: ReadonlySet<string>
  settings: UserSettings
  references: ReferenceAmounts
  ratings: Map<string, RatingEntry> | undefined
}) {
  const navigate = useNavigate()
  const addItem = useAddPlanItem(weekStart)
  const [addingDay, setAddingDay] = useState<Weekday | null>(null)
  const itemsByDay = new Map(plan.items.map((item) => [item.day, item]))
  const shoppingDay = settings.shopping_day
  const offer = weeklyOffer({ curatedIds: suggestedIds, allIds: [...recipes.keys()], ratings, previousWeekIds })

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-2.5">
        {WEEKDAYS.map((day) => {
          const item = itemsByDay.get(day)
          const recipe = item ? recipes.get(item.recipe_id) : undefined
          const status = dayStatus(weekStart, day, today)
          const date = dateOfWeekday(weekStart, day)
          if (item && recipe) {
            const rating = ratings.get(recipe.id)
            return (
              <MealDay
                key={day}
                day={day}
                date={date}
                status={status}
                item={item}
                recipe={recipe}
                protein={proteinFor(recipe, item.portions, references)}
                cooked={rating ? isInWeek(rating.cooked_at, weekStart) : false}
                rating={rating}
              />
            )
          }
          return (
            <FreeDay
              key={day}
              day={day}
              date={date}
              status={status}
              onAdd={isPlanningWeek && status !== 'past' ? () => setAddingDay(day) : undefined}
            />
          )
        })}
      </ol>

      {addItem.isError && (
        <Notice tone="warning" title="Nicht gespeichert">
          Prüfe deine Verbindung und versuche es nochmals.
        </Notice>
      )}

      {isPlanningWeek && (
        <>
          <Link
            to="/einkauf"
            className="mt-2 flex min-h-16 items-center gap-3 rounded-3xl bg-primary px-5 py-4 text-on-primary transition active:scale-[0.99]"
          >
            <span className="flex size-10 items-center justify-center rounded-full bg-accent text-on-accent">
              <BasketIcon className="size-5" />
            </span>
            <span className="flex-1">
              <span className="block font-bold">Einkaufsliste</span>
              {shoppingDay !== null && (
                <span className="block text-sm opacity-80">
                  Einkauf am {WEEKDAY_LONG[shoppingDay]} {formatShortDate(dateOfWeekday(weekStart, shoppingDay))}
                </span>
              )}
            </span>
            <ChevronRightIcon className="size-5" />
          </Link>

          <button
            type="button"
            onClick={() => navigate('/woche/planen')}
            className="mx-auto min-h-11 px-4 text-sm font-semibold text-ink-muted hover:text-ink"
          >
            Auswahl ändern
          </button>
        </>
      )}

      <AddRecipeSheet
        day={addingDay}
        recipes={recipes}
        offeredIds={[...offer.suggested, ...offer.favourites]}
        hiddenIds={new Set([...recipes.keys()].filter((id) => isNeverSuggested(ratings, id)))}
        plannedIds={new Set(plan.items.map((i) => i.recipe_id))}
        portions={settings.default_portions}
        references={references}
        onClose={() => setAddingDay(null)}
        onPick={(recipeId) => {
          if (addingDay === null) return
          addItem.mutate({
            planId: plan.id,
            item: { recipe_id: recipeId, day: addingDay, portions: settings.default_portions },
          })
          setAddingDay(null)
        }}
      />
    </div>
  )
}

function DayHeader({
  day,
  date,
  status,
  filled,
  trailing,
}: {
  day: Weekday
  date: Date
  status: DayStatus
  filled: boolean
  trailing?: ReactNode
}) {
  return (
    <header className="@container flex items-center gap-3">
      <DayMark filled={filled} />
      <h2 className={`font-extrabold ${status === 'past' ? 'text-ink-muted' : ''}`}>{WEEKDAY_LONG[day]}</h2>
      <span className="text-sm text-ink-muted tabular-nums">{formatShortDate(date)}</span>
      {trailing && <span className="ml-auto">{trailing}</span>}
    </header>
  )
}

const todayRing = (status: DayStatus) => (status === 'today' ? 'ring-2 ring-primary' : 'ring-1 ring-line')

/** A day with a dish: the photo row of the recipe and, next to the day, «Kochen» (or «Gekocht»). */
function MealDay({
  day,
  date,
  status,
  item,
  recipe,
  protein,
  cooked,
  rating,
}: {
  day: Weekday
  date: Date
  status: DayStatus
  item: PlanItem
  recipe: Recipe
  protein: number
  cooked: boolean
  rating: RatingEntry | undefined
}) {
  return (
    <li id={`tag-${day}`} className="scroll-mt-4">
      <article className={`rounded-3xl bg-card p-4 shadow-sm ${todayRing(status)}`}>
        <DayHeader
          day={day}
          date={date}
          status={status}
          filled
          trailing={
            // The words need room next to a long day («Donnerstag»): on narrow phones only the
            // icon and the check show (screen readers still get the words).
            cooked && rating ? (
              <span className="inline-flex min-h-11 items-center gap-2 text-sm font-bold">
                <span className="flex size-7 items-center justify-center rounded-full bg-accent text-on-accent">
                  <CheckIcon className="size-4" strokeWidth={3} />
                </span>
                <span className="sr-only @min-[20rem]:not-sr-only">Gekocht</span>
                <span aria-hidden="true">{ratingOption(rating.rating).emoji}</span>
                <span className="sr-only">{ratingOption(rating.rating).label}</span>
              </span>
            ) : (
              <Link
                to={`/kochen/${recipe.id}?portionen=${item.portions}`}
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-accent px-3 text-sm font-bold text-on-accent transition active:scale-95 @min-[19rem]:px-4"
              >
                <PotIcon className="size-5" />
                <span className="sr-only @min-[19rem]:not-sr-only">Kochen</span>
              </Link>
            )
          }
        />

        <Link
          to={`/rezepte/${recipe.id}?portionen=${item.portions}`}
          className="mt-3 block rounded-2xl transition active:scale-[0.99]"
        >
          <RecipeRow recipe={recipe} protein={protein} size="lg" />
        </Link>
      </article>
    </li>
  )
}

/** A free day stays quiet: just the day and, if it can still be planned, a «+». */
function FreeDay({
  day,
  date,
  status,
  onAdd,
}: {
  day: Weekday
  date: Date
  status: DayStatus
  onAdd?: () => void
}) {
  return (
    <li id={`tag-${day}`} className="scroll-mt-4">
      <article className={`rounded-3xl px-4 ${onAdd ? 'py-1.5' : 'py-3'} ${todayRing(status)}`}>
        <DayHeader
          day={day}
          date={date}
          status={status}
          filled={false}
          trailing={
            onAdd && (
              <button
                type="button"
                onClick={onAdd}
                aria-label={`Rezept für ${WEEKDAY_LONG[day]} hinzufügen`}
                className="flex size-11 items-center justify-center rounded-full text-ink-muted ring-1 ring-line transition hover:bg-card hover:text-ink active:scale-95"
              >
                <PlusIcon className="size-5" />
              </button>
            )
          }
        />
      </article>
    </li>
  )
}

/**
 * Pick a recipe for a free day: this week's offer first (suggestions and 👑), then all other
 * recipes. Recipes rated 💩 are not offered at all.
 */
function AddRecipeSheet({
  day,
  recipes,
  offeredIds,
  hiddenIds,
  plannedIds,
  portions,
  references,
  onClose,
  onPick,
}: {
  day: Weekday | null
  recipes: Map<string, Recipe>
  offeredIds: string[]
  hiddenIds: ReadonlySet<string>
  plannedIds: ReadonlySet<string>
  portions: number
  references: ReferenceAmounts
  onClose: () => void
  onPick: (recipeId: string) => void
}) {
  const open = day !== null
  const suggested = offeredIds.flatMap((id) => {
    const recipe = recipes.get(id)
    return recipe && !plannedIds.has(id) ? [recipe] : []
  })
  const others = [...recipes.values()].filter(
    (r) => !plannedIds.has(r.id) && !offeredIds.includes(r.id) && !hiddenIds.has(r.id),
  )

  const renderList = (list: Recipe[]) => (
    <ul className="flex flex-col gap-2">
      {list.map((recipe) => (
        <li key={recipe.id}>
          <button
            type="button"
            onClick={() => onPick(recipe.id)}
            className="w-full rounded-2xl bg-card p-3 text-left ring-1 ring-line transition hover:bg-ink/5 active:scale-[0.99]"
          >
            <RecipeRow
              recipe={recipe}
              protein={proteinFor(recipe, portions, references)}
              trailing={
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent">
                  <PlusIcon className="size-5" />
                </span>
              }
            />
          </button>
        </li>
      ))}
    </ul>
  )

  return (
    <Sheet open={open} onClose={onClose} title={day ? `Rezept für ${WEEKDAY_LONG[day]}` : ''}>
      {suggested.length === 0 && others.length === 0 ? (
        <p className="px-1 text-ink-muted">Keine weiteren Rezepte zum Einplanen.</p>
      ) : (
        <div className="flex flex-col gap-5">
          {suggested.length > 0 && (
            <section>
              <h3 className="mb-2 px-1 text-sm font-bold tracking-wide text-ink-muted uppercase">Diese Woche</h3>
              {renderList(suggested)}
            </section>
          )}
          {others.length > 0 && (
            <section>
              <h3 className="mb-2 px-1 text-sm font-bold tracking-wide text-ink-muted uppercase">Weitere Rezepte</h3>
              {renderList(others)}
            </section>
          )}
        </div>
      )}
    </Sheet>
  )
}
