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
import { ratingOption, WEEKDAY_LONG, WEEKDAY_SHORT, WEEKDAYS } from '../lib/constants'
import { recipeNutritionPerPortion, roundNutrition } from '../lib/nutrition'
import type { IsoDate, Weekday } from '../lib/types'
import {
  dateOfWeekday,
  dayStatus,
  formatShortDate,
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
  const itemsByDay = new Map(plan.items.map((item) => [item.day, item]))
  const shoppingDate = dateOfWeekday(weekStart, settings.shopping_day)

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-3">
        {WEEKDAYS.map((day) => {
          const item = itemsByDay.get(day)
          const recipe = item ? recipes.get(item.recipe_id) : undefined
          const status = dayStatus(weekStart, day, today)
          return (
            <DayBox key={day} day={day} date={dateOfWeekday(weekStart, day)} status={status}>
              {item && recipe && (
                <MealContent
                  item={item}
                  recipe={recipe}
                  status={status}
                  weekStart={weekStart}
                  references={references}
                  rating={ratings?.get(recipe.id)}
                  onPortionsChange={(portions) => updatePortions.mutate({ itemId: item.id, portions })}
                />
              )}
            </DayBox>
          )
        })}
      </ol>

      {updatePortions.isError && (
        <Notice tone="warning" title="Portionen nicht gespeichert">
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
              <span className="block text-sm opacity-80">
                Einkauf am {WEEKDAY_LONG[settings.shopping_day]} {formatShortDate(shoppingDate)}
              </span>
            </span>
            <ChevronRightIcon className="size-5" />
          </Link>

          <Button variant="secondary" onClick={() => navigate('/woche/planen')}>
            Auswahl ändern
          </Button>
        </>
      )}
    </div>
  )
}

/** One box per day. Days without a dish stay a slim row. */
function DayBox({
  day,
  date,
  status,
  children,
}: {
  day: Weekday
  date: Date
  status: DayStatus
  children?: ReactNode
}) {
  const hasMeal = Boolean(children)
  return (
    <li id={`tag-${day}`} className="scroll-mt-4">
      <article
        className={`rounded-3xl bg-card shadow-sm ${status === 'today' ? 'ring-2 ring-primary' : 'ring-1 ring-line'} ${
          hasMeal ? 'p-4' : 'px-4 py-3'
        }`}
        aria-label={`${WEEKDAY_LONG[day]} ${formatShortDate(date)}`}
      >
        <header className="flex items-center gap-3">
          <DayMark filled={hasMeal} />
          <h2 className={`font-extrabold ${status === 'past' ? 'text-ink-muted' : ''}`}>{WEEKDAY_LONG[day]}</h2>
          <span className="text-sm text-ink-muted tabular-nums">{formatShortDate(date)}</span>
          <span className="ml-auto">
            {status === 'today' ? (
              <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-on-accent">Heute</span>
            ) : (
              !hasMeal && <span className="text-sm text-ink-muted">Frei</span>
            )}
          </span>
        </header>
        {children}
      </article>
    </li>
  )
}

function MealContent({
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
    <div className="mt-3">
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
          <PortionStepper compact value={item.portions} min={MIN_PORTIONS} max={MAX_PORTIONS} onChange={onPortionsChange} />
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
