import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from '../components/icons'
import { NoteEditor } from '../components/NoteEditor'
import { RatingPicker } from '../components/RatingPicker'
import { PortionStepper, RecipeTile, ScaledIngredientList } from '../components/recipe'
import { StepIcon } from '../components/step'
import { Button, Card, ErrorState, LoadingState, Notice } from '../components/ui'
import { IngredientsSheet } from '../cooking/IngredientsSheet'
import { TimerCard } from '../cooking/TimerCard'
import { TimerTray } from '../cooking/TimerTray'
import { useCookingSession } from '../cooking/useCookingSession'
import { useWakeLock } from '../cooking/useWakeLock'
import { useRecipeNotes } from '../data/notes'
import { MAX_PORTIONS, MIN_PORTIONS } from '../data/plans'
import { useRateRecipe, useRatings } from '../data/ratings'
import { useRecipeMap, type Recipe, type RecipeLine } from '../data/recipes'
import { usePantry, useReferenceAmounts, useUserSettings, type ReferenceAmounts } from '../data/settings'
import { ratingOption, STEP_ACTION_LABELS } from '../lib/constants'
import { scaleLines, scaleStepLines, type ScaledLine } from '../lib/scaling'
import { formatDuration } from '../lib/timers'

function parsePortions(value: string | null): number | null {
  const n = Number(value)
  return Number.isInteger(n) && n >= MIN_PORTIONS && n <= MAX_PORTIONS ? n : null
}

/** Full-screen cooking mode (M3), outside the tab layout. */
export function CookingPage() {
  const { id = '' } = useParams()
  const [searchParams] = useSearchParams()
  const recipes = useRecipeMap()
  const settings = useUserSettings()
  const references = useReferenceAmounts()
  const pantry = usePantry()
  const notes = useRecipeNotes()

  const queries = [recipes, settings, references, pantry, notes]
  if (queries.some((q) => q.isPending)) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <LoadingState />
      </div>
    )
  }

  const error = queries.find((q) => q.error)?.error
  if (error || !recipes.data || !settings.data || !references.data || !pantry.data || !notes.data) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-10">
        <ErrorState error={error} onRetry={() => queries.forEach((q) => void q.refetch())} />
      </div>
    )
  }

  const recipe = recipes.data.get(id)
  if (!recipe) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-10">
        <Card>
          <p className="font-bold">Rezept nicht gefunden.</p>
        </Card>
      </div>
    )
  }

  return (
    <CookingView
      key={recipe.id}
      recipe={recipe}
      initialPortions={parsePortions(searchParams.get('portionen')) ?? settings.data.default_portions}
      references={references.data}
      pantryIds={new Set(pantry.data.map((p) => p.ingredient_id))}
      note={notes.data.get(recipe.id) ?? ''}
    />
  )
}

function CookingView({
  recipe,
  initialPortions,
  references,
  pantryIds,
  note,
}: {
  recipe: Recipe
  initialPortions: number
  references: ReferenceAmounts
  pantryIds: ReadonlySet<string>
  note: string
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const session = useCookingSession(recipe, initialPortions)
  const wakeLock = useWakeLock()
  const [sheetOpen, setSheetOpen] = useState(false)
  const { setView } = session

  const stepCount = recipe.steps.length
  const finishView = stepCount + 1
  const view = session.view
  const lines = scaleLines(recipe.lines, session.portions, recipe.base_portions, references)

  function goTo(next: number) {
    session.dismissRestored()
    setView(Math.min(Math.max(0, next), finishView))
    window.scrollTo({ top: 0 })
  }

  // Arrow keys on a laptop, Escape closes the ingredients sheet.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (event.key === 'Escape') setSheetOpen(false)
      if (event.key === 'ArrowRight') setView((v) => Math.min(v + 1, finishView))
      if (event.key === 'ArrowLeft') setView((v) => Math.max(v - 1, 0))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [setView, finishView])

  function leave() {
    if (location.key !== 'default') navigate(-1)
    else navigate(`/rezepte/${recipe.id}`)
  }

  function close() {
    const active = session.timers.some((t) => t.status === 'running' || t.status === 'ringing')
    if (
      active &&
      !window.confirm(
        'Es laufen noch Timer. Kochmodus verlassen? Die Timer laufen weiter, der Alarm ertönt aber nur im Kochmodus.',
      )
    ) {
      return
    }
    leave()
  }

  const progress = finishView > 0 ? view / finishView : 0
  const headerLabel = view === 0 ? 'Übersicht' : view === finishView ? 'Fertig' : `Schritt ${view} von ${stepCount}`

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="sticky top-0 z-20 bg-surface/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-3 py-2">
          <button
            type="button"
            onClick={close}
            aria-label="Kochmodus beenden"
            className="flex size-11 items-center justify-center rounded-full hover:bg-ink/5"
          >
            <CloseIcon className="size-6" />
          </button>
          <span className="text-sm font-bold" aria-live="polite">
            {headerLabel}
          </span>
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="min-h-11 rounded-full bg-card px-4 text-sm font-bold ring-1 ring-line"
          >
            Zutaten
          </button>
        </div>
        <div className="mx-auto max-w-2xl px-4">
          <div className="h-1.5 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
        <div className="mx-auto max-w-2xl px-4 pt-2">
          <TimerTray
            timers={session.timers}
            now={session.now}
            currentView={view}
            onSelect={goTo}
            onDismiss={session.dismiss}
          />
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-8">
        {session.restored && view !== finishView && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl bg-accent/25 py-1 pr-1 pl-4 text-sm">
            <span className="font-semibold">Weitergemacht, wo du aufgehört hast.</span>
            <button type="button" onClick={session.restart} className="min-h-11 shrink-0 px-3 font-bold underline">
              Neu starten
            </button>
          </div>
        )}

        {view === 0 && (
          <Overview
            recipe={recipe}
            portions={session.portions}
            onPortionsChange={session.setPortions}
            lines={lines}
            pantryIds={pantryIds}
            note={note}
            wakeLockUnsupported={wakeLock === 'unsupported'}
          />
        )}

        {view > 0 && view <= stepCount && (
          <StepView
            recipe={recipe}
            index={view}
            lines={scaleStepLines(
              recipe.steps[view - 1]?.ingredients ?? [],
              recipe.lines,
              session.portions,
              recipe.base_portions,
              references,
            )}
            pantryIds={pantryIds}
            timer={session.timers.find((t) => t.stepIndex === view)}
            now={session.now}
            actions={{
              onStart: session.start,
              onPause: session.pause,
              onReset: session.reset,
              onAdjust: session.adjust,
              onDismiss: session.dismiss,
            }}
          />
        )}

        {view === finishView && (
          <FinishView
            recipe={recipe}
            note={note}
            onBack={() => goTo(stepCount)}
            onDone={() => {
              const running = session.timers.some((t) => t.status === 'running' || t.status === 'ringing')
              if (running && !window.confirm('Es läuft noch ein Timer. Kochen trotzdem beenden?')) return
              session.finish()
              navigate('/woche')
            }}
          />
        )}
      </main>

      {view !== finishView && (
        <footer className="sticky bottom-0 z-20 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
          <div className="mx-auto flex max-w-2xl gap-3 px-4 py-3">
            {view > 0 && (
              <Button variant="secondary" onClick={() => goTo(view - 1)} aria-label="Vorheriger Schritt">
                <ChevronLeftIcon className="size-5" />
                Zurück
              </Button>
            )}
            <Button
              variant={view === stepCount ? 'accent' : 'primary'}
              className="flex-1"
              onClick={() => goTo(view + 1)}
            >
              {view === 0 ? 'Los geht’s' : view === stepCount ? 'Fertig' : 'Weiter'}
              <ChevronRightIcon className="size-5" />
            </Button>
          </div>
        </footer>
      )}

      <IngredientsSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        portions={session.portions}
        lines={lines}
        pantryIds={pantryIds}
      />
    </div>
  )
}

function Overview({
  recipe,
  portions,
  onPortionsChange,
  lines,
  pantryIds,
  note,
  wakeLockUnsupported,
}: {
  recipe: Recipe
  portions: number
  onPortionsChange: (portions: number) => void
  lines: Parameters<typeof ScaledIngredientList>[0]['lines']
  pantryIds: ReadonlySet<string>
  note: string
  wakeLockUnsupported: boolean
}) {
  const timerCount = recipe.steps.filter((s) => s.timer_seconds).length
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <RecipeTile recipe={recipe} className="size-20 shrink-0 rounded-2xl" emojiClassName="text-4xl" />
        <div className="min-w-0">
          <h1 className="text-2xl leading-tight font-extrabold tracking-tight">{recipe.title}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {recipe.steps.length} Schritte · {timerCount} Timer · ca. {recipe.total_minutes} Min total
          </p>
        </div>
      </div>

      {note && <Notice title="Deine Notiz">{note}</Notice>}

      <section aria-labelledby="mise-en-place">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="mise-en-place" className="text-xl font-extrabold">
            Bereitlegen
          </h2>
          <PortionStepper value={portions} min={MIN_PORTIONS} max={MAX_PORTIONS} onChange={onPortionsChange} />
        </div>
        <ScaledIngredientList lines={lines} pantryIds={pantryIds} />
      </section>

      {wakeLockUnsupported && (
        <p className="text-sm text-ink-muted">
          Dein Browser kann den Bildschirm nicht wach halten. Stelle die automatische Sperre für das Kochen allenfalls
          länger ein.
        </p>
      )}
    </div>
  )
}

function StepView({
  recipe,
  index,
  lines,
  pantryIds,
  timer,
  now,
  actions,
}: {
  recipe: Recipe
  index: number
  lines: ScaledLine<RecipeLine>[]
  pantryIds: ReadonlySet<string>
  timer: Parameters<typeof TimerCard>[0]['timer'] | undefined
  now: number
  actions: Omit<Parameters<typeof TimerCard>[0], 'timer' | 'now'>
}) {
  const step = recipe.steps[index - 1]
  const next = recipe.steps[index]
  if (!step) return null

  return (
    <article className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <StepIcon action={step.action} number={index} size="lg" />
        <div className="min-w-0">
          <p className="text-sm font-bold tracking-wide text-ink-muted uppercase">
            Schritt {index}
            {step.action && ` · ${STEP_ACTION_LABELS[step.action]}`}
          </p>
          <h1 className="mt-0.5 text-3xl leading-tight font-extrabold tracking-tight">
            {step.title ?? `Schritt ${index}`}
          </h1>
        </div>
      </div>

      <p className="text-xl leading-relaxed">{step.content}</p>

      {lines.length > 0 && (
        <section aria-labelledby={`step-${index}-ingredients`}>
          <h2
            id={`step-${index}-ingredients`}
            className="mb-2 px-1 text-sm font-bold tracking-wide text-ink-muted uppercase"
          >
            Dafür brauchst du
          </h2>
          <ScaledIngredientList lines={lines} pantryIds={pantryIds} />
        </section>
      )}

      {timer && <TimerCard timer={timer} now={now} {...actions} />}

      <div className="flex items-center gap-4 rounded-3xl border border-dashed border-ink/20 p-4">
        {next ? (
          <>
            <StepIcon action={next.action} number={index + 1} />
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-wide text-ink-muted uppercase">Als Nächstes</p>
              <p className="mt-0.5 font-bold">{next.title ?? `Schritt ${index + 1}`}</p>
              <p className="mt-0.5 line-clamp-2 text-sm text-ink-muted">{next.content}</p>
              {next.timer_seconds && (
                <p className="mt-1 text-sm font-semibold text-ink-muted">Timer {formatDuration(next.timer_seconds * 1000)}</p>
              )}
            </div>
          </>
        ) : (
          <div>
            <p className="text-xs font-bold tracking-wide text-ink-muted uppercase">Als Nächstes</p>
            <p className="mt-0.5 font-bold">Fertig, dann kurz bewerten</p>
          </div>
        )}
      </div>
    </article>
  )
}

function FinishView({
  recipe,
  note,
  onBack,
  onDone,
}: {
  recipe: Recipe
  note: string
  onBack: () => void
  onDone: () => void
}) {
  const ratings = useRatings()
  const rate = useRateRecipe()
  const current = ratings.data?.get(recipe.id)?.rating ?? null
  const [ratedNow, setRatedNow] = useState(false)

  return (
    <div className="flex flex-col gap-8 pt-4">
      <div className="text-center">
        <p className="text-6xl" aria-hidden="true">
          🍽️
        </p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight">En Guete!</h1>
        <p className="mt-2 text-ink-muted">{recipe.title}</p>
      </div>

      <section aria-labelledby="rating-title" className="flex flex-col gap-3">
        <div>
          <h2 id="rating-title" className="text-xl font-extrabold">
            Und, wie war’s?
          </h2>
          <p className="mt-1 text-sm text-ink-muted">Wie oft soll das wieder auf den Tisch?</p>
        </div>
        <RatingPicker
          value={ratedNow ? current : null}
          disabled={rate.isPending}
          onChange={(rating) => {
            setRatedNow(true)
            rate.mutate({ recipeId: recipe.id, rating })
          }}
        />
        <p className="min-h-5 text-sm text-ink-muted" aria-live="polite">
          {rate.isError
            ? 'Bewertung nicht gespeichert, versuche es nochmals.'
            : ratedNow && current && rate.isSuccess
              ? ratingOption(current).saved
              : 'Deine Bewertung markiert das Rezept auch als gekocht.'}
        </p>
      </section>

      <NoteEditor recipeId={recipe.id} initialNote={note} label="Notiz für das nächste Mal" />

      <div className="flex flex-col gap-2">
        <Button block onClick={onDone}>
          Zurück zur Woche
        </Button>
        <Button variant="ghost" block onClick={onBack}>
          Zum letzten Schritt
        </Button>
      </div>
    </div>
  )
}
