import { useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { CheckIcon, ChevronDownIcon, PlusIcon, TrashIcon } from '../components/icons'
import { Button, Card, ErrorState, LoadingState, PageHeader } from '../components/ui'
import { useScrollAnchor } from '../components/useScrollAnchor'
import { useMealPlan, type MealPlan } from '../data/plans'
import { useRecipeMap, type Recipe } from '../data/recipes'
import { usePantry, useReferenceAmounts, useUserSettings, type PantryEntry, type ReferenceAmounts } from '../data/settings'
import {
  useAddManualItem,
  useDeleteManualItem,
  useManualItems,
  useShoppingChecks,
  useToggleCheck,
  useToggleManualItem,
  type ManualItem,
} from '../data/shopping'
import { CATEGORY_LABELS, CATEGORY_ORDER, WEEKDAY_LONG, WEEKDAY_SHORT } from '../lib/constants'
import { buildShoppingList, planToShoppingLines, type PlannedRecipe, type ShoppingItem } from '../lib/shoppingList'
import type { Category, IsoDate, Weekday } from '../lib/types'
import { formatQuantity } from '../lib/units'
import { dateOfWeekday, formatShortDate, formatWeekRange, getPlanningWeekStart, isoWeekNumber } from '../lib/week'

export function ShoppingPage() {
  const [weekStart] = useState(() => getPlanningWeekStart())
  const plan = useMealPlan(weekStart)
  const recipes = useRecipeMap()
  const settings = useUserSettings()
  const references = useReferenceAmounts()
  const pantry = usePantry()

  const queries = [plan, recipes, settings, references, pantry]
  const header = <PageHeader title="Einkauf" subtitle={weekLabel(weekStart)} />

  if (queries.some((q) => q.isPending)) {
    return (
      <>
        {header}
        <LoadingState />
      </>
    )
  }

  const error = queries.find((q) => q.error)?.error
  if (error || plan.data === undefined || !recipes.data || !settings.data || !references.data || !pantry.data) {
    return (
      <>
        {header}
        <ErrorState error={error} onRetry={() => queries.forEach((q) => void q.refetch())} />
      </>
    )
  }

  if (!plan.data) {
    return (
      <>
        {header}
        <NoPlan />
      </>
    )
  }

  return (
    <ShoppingList
      plan={plan.data}
      weekStart={weekStart}
      shoppingDay={settings.data.shopping_day}
      recipes={recipes.data}
      references={references.data}
      pantry={pantry.data}
    />
  )
}

/** «Woche 51 · 14.12. – 20.12.», the subtitle without a fixed shopping day. */
function weekLabel(weekStart: IsoDate): string {
  return `Woche ${isoWeekNumber(weekStart)} · ${formatWeekRange(weekStart)}`
}

function NoPlan() {
  const navigate = useNavigate()
  return (
    <Card className="flex flex-col items-start gap-4">
      <div>
        <h2 className="text-xl font-extrabold">Noch keine Einkaufsliste</h2>
        <p className="mt-2 text-ink-muted">Sobald du die Rezepte für diese Woche gewählt hast, steht hier alles, was du kaufen musst.</p>
      </div>
      <Button block onClick={() => navigate('/woche/planen')}>
        Rezepte für diese Woche auswählen
      </Button>
    </Card>
  )
}

function ShoppingList({
  plan,
  weekStart,
  shoppingDay,
  recipes,
  references,
  pantry,
}: {
  plan: MealPlan
  weekStart: IsoDate
  shoppingDay: Weekday | null
  recipes: Map<string, Recipe>
  references: ReferenceAmounts
  pantry: PantryEntry[]
}) {
  const checks = useShoppingChecks(plan.id)
  const manual = useManualItems(plan.id)
  const toggleCheck = useToggleCheck(plan.id)
  const toggleManual = useToggleManualItem(plan.id)
  const deleteManual = useDeleteManualItem(plan.id)
  // The add form stays where it is while a new item appears in a section above it.
  const addFormRef = useRef<HTMLDivElement>(null)
  const anchor = useScrollAnchor(addFormRef)

  // Computed from the plan on every render, never stored (docs/SPEC.md).
  const list = useMemo(() => {
    const planned: PlannedRecipe[] = plan.items.flatMap((item) => {
      const recipe = recipes.get(item.recipe_id)
      return recipe ? [{ recipeId: recipe.id, day: item.day, portions: item.portions, recipe }] : []
    })
    const pantryIds = new Set(pantry.map((p) => p.ingredient_id))
    return buildShoppingList(planToShoppingLines(planned, references), pantryIds)
  }, [plan, recipes, references, pantry])

  const checked = new Set(checks.data ?? [])
  const manualItems = manual.data ?? []
  const listItems = list.sections.flatMap((s) => s.items)
  const total = listItems.length + manualItems.length
  const done = listItems.filter((i) => checked.has(i.key)).length + manualItems.filter((i) => i.checked).length

  const onToggle = (item: ShoppingItem) => toggleCheck.mutate({ itemKey: item.key, checked: !checked.has(item.key) })
  const syncError = toggleCheck.isError || toggleManual.isError || deleteManual.isError

  return (
    <>
      <PageHeader
        title="Einkauf"
        subtitle={
          shoppingDay === null
            ? weekLabel(weekStart)
            : `Einkauf am ${WEEKDAY_LONG[shoppingDay]} ${formatShortDate(dateOfWeekday(weekStart, shoppingDay))}`
        }
      />

      <Progress done={done} total={total} />

      {syncError && (
        <p className="mb-4 rounded-2xl bg-alert/10 p-3 text-sm" role="alert">
          Eine Änderung wurde nicht gespeichert. Prüfe deine Verbindung.
        </p>
      )}

      <div className="flex flex-col gap-6">
        {CATEGORY_ORDER.map((category) => {
          const items = list.sections.find((s) => s.category === category)?.items ?? []
          const extras = manualItems.filter((m) => m.category === category)
          if (items.length === 0 && extras.length === 0) return null
          return (
            <section key={category} aria-labelledby={`cat-${category}`}>
              <h2 id={`cat-${category}`} className="mb-2 px-1 text-sm font-bold tracking-wide text-ink-muted uppercase">
                {CATEGORY_LABELS[category]}
              </h2>
              <ul className="divide-y divide-line rounded-3xl bg-card px-2 ring-1 ring-line">
                {items.map((item) => (
                  <ShoppingRow key={item.key} item={item} checked={checked.has(item.key)} onToggle={() => onToggle(item)} />
                ))}
                {extras.map((item) => (
                  <ManualRow
                    key={item.id}
                    item={item}
                    onToggle={() => toggleManual.mutate({ id: item.id, checked: !item.checked })}
                    onDelete={() => deleteManual.mutate(item.id)}
                  />
                ))}
              </ul>
            </section>
          )
        })}

        {list.pantry.length > 0 && (
          <details className="group rounded-3xl bg-card ring-1 ring-line">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 font-bold [&::-webkit-details-marker]:hidden">
              <span>
                Vorrat checken{' '}
                <span className="font-semibold text-ink-muted">
                  ({list.pantry.filter((i) => checked.has(i.key)).length}/{list.pantry.length})
                </span>
              </span>
              <ChevronDownIcon className="size-5 transition group-open:rotate-180" />
            </summary>
            <p className="px-5 text-sm text-ink-muted">Hast du meistens zu Hause. Kurz prüfen, ob noch genug da ist.</p>
            <ul className="mt-1 divide-y divide-line px-2 pb-2">
              {list.pantry.map((item) => (
                <ShoppingRow key={item.key} item={item} checked={checked.has(item.key)} onToggle={() => onToggle(item)} />
              ))}
            </ul>
          </details>
        )}

        <div ref={addFormRef}>
          <AddManualItem planId={plan.id} onAddStart={anchor.hold} onAddEnd={anchor.release} />
        </div>
      </div>
    </>
  )
}

function Progress({ done, total }: { done: number; total: number }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100)
  return (
    <div className="mb-6">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-semibold">
          {done === total && total > 0 ? 'Alles erledigt' : `${done} von ${total} erledigt`}
        </span>
        <span className="text-ink-muted tabular-nums">{percent} %</span>
      </div>
      <div
        className="mt-2 h-3 overflow-hidden rounded-full bg-ink/10"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-label="Fortschritt Einkauf"
      >
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

function Checkbox({ checked, onToggle, label }: { checked: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className="flex size-12 shrink-0 items-center justify-center"
    >
      <span
        className={`flex size-7 items-center justify-center rounded-lg ring-2 transition ${
          checked ? 'bg-accent text-on-accent ring-accent' : 'bg-card ring-ink/25'
        }`}
      >
        {checked && <CheckIcon className="size-5" strokeWidth={3} />}
      </span>
    </button>
  )
}

function ShoppingRow({ item, checked, onToggle }: { item: ShoppingItem; checked: boolean; onToggle: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <li>
      <div className="flex items-center">
        <Checkbox checked={checked} onToggle={onToggle} label={`${item.name} abhaken`} />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className={`flex min-h-12 flex-1 items-center justify-between gap-3 pr-3 text-left ${
            checked ? 'text-ink-muted' : ''
          }`}
        >
          {/* A ticked row is struck through as a whole, quantity included. */}
          <span className={checked ? 'line-through' : ''}>{item.name}</span>
          <span className={`shrink-0 font-semibold tabular-nums ${checked ? 'line-through' : ''}`}>
            {formatQuantity(item.quantity)}
          </span>
        </button>
      </div>
      {open && (
        <ul className="mb-3 ml-12 mr-3 rounded-2xl bg-surface p-3 text-sm">
          {item.sources.map((source) => (
            <li key={`${source.recipeId}-${source.day}`} className="flex justify-between gap-3 py-0.5">
              <span className="min-w-0">
                <span className="font-semibold">{WEEKDAY_SHORT[source.day]}</span> · {source.recipeTitle}
              </span>
              <span className="shrink-0 tabular-nums text-ink-muted">{formatQuantity(source.quantity)}</span>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

function ManualRow({ item, onToggle, onDelete }: { item: ManualItem; onToggle: () => void; onDelete: () => void }) {
  return (
    <li className="flex items-center">
      <Checkbox checked={item.checked} onToggle={onToggle} label={`${item.label} abhaken`} />
      <span className={`min-h-12 flex-1 py-3 ${item.checked ? 'text-ink-muted line-through' : ''}`}>{item.label}</span>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`${item.label} entfernen`}
        className="flex size-12 shrink-0 items-center justify-center text-ink-muted hover:text-ink"
      >
        <TrashIcon className="size-5" />
      </button>
    </li>
  )
}

/**
 * Adds an item without moving the screen: the item shows up at once, the form stays in place
 * (`onAddStart`/`onAddEnd`) and the field keeps the focus, so the keyboard stays open for the next one.
 */
function AddManualItem({
  planId,
  onAddStart,
  onAddEnd,
}: {
  planId: string
  onAddStart: () => void
  onAddEnd: () => void
}) {
  const add = useAddManualItem(planId)
  const inputRef = useRef<HTMLInputElement>(null)
  const [label, setLabel] = useState('')
  const [category, setCategory] = useState<Category>('sonstiges')
  const [lastAdded, setLastAdded] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = label.trim().slice(0, 200)
    if (!value) return
    onAddStart()
    add.mutate(
      { id: crypto.randomUUID(), label: value, category },
      {
        onError: () => {
          setLabel(value)
          setLastAdded(null)
        },
        onSettled: onAddEnd,
      },
    )
    setLabel('')
    setLastAdded(value)
    inputRef.current?.focus()
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label htmlFor="manual-label" className="font-bold">
          Artikel hinzufügen
        </label>
        <input
          ref={inputRef}
          id="manual-label"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder={lastAdded ? `✓ ${lastAdded} hinzugefügt` : 'z.B. Kaffee, Zahnpasta'}
          maxLength={200}
          autoComplete="off"
          className="min-h-12 rounded-2xl bg-surface px-4 text-base ring-1 ring-line outline-none focus:ring-2 focus:ring-ink"
        />
        <p className="sr-only" aria-live="polite">
          {lastAdded ? `${lastAdded} hinzugefügt` : ''}
        </p>
        <div className="flex gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            aria-label="Bereich im Laden"
            className="min-h-12 min-w-0 flex-1 rounded-2xl bg-surface px-3 text-base ring-1 ring-line outline-none focus:ring-2 focus:ring-ink"
          >
            {CATEGORY_ORDER.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
          {/* Keeps the focus in the field on tap, so the keyboard does not close and reopen. */}
          <Button
            type="submit"
            disabled={!label.trim()}
            aria-label="Artikel hinzufügen"
            onMouseDown={(e) => e.preventDefault()}
          >
            <PlusIcon className="size-5" />
            Hinzufügen
          </Button>
        </div>
        {add.isError && (
          <p className="text-sm" role="alert">
            Konnte nicht gespeichert werden. Versuche es nochmals.
          </p>
        )}
      </form>
    </Card>
  )
}
