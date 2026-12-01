import type { ReactNode } from 'react'
import { AUTO_LOGIN_EMAIL } from '../auth/autoLogin'
import { useAuth } from '../auth/useAuth'
import { ClockIcon, CloseIcon } from '../components/icons'
import { NumberStepper, PortionStepper, ToggleChip } from '../components/recipe'
import { Button, Card, ErrorState, LoadingState, Notice, PageHeader } from '../components/ui'
import { MAX_PORTIONS, MIN_PORTIONS } from '../data/plans'
import {
  useIngredients,
  usePantry,
  useReferenceAmounts,
  useSetReferenceAmount,
  useTogglePantryItem,
  useUpdateSettings,
  useUserSettings,
  type IngredientOption,
  type PantryEntry,
  type ReferenceAmounts,
  type UserSettings,
} from '../data/settings'
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  NUTRITION_SOURCE,
  SIDE_TYPE_DEFAULT_GRAMS,
  SIDE_TYPE_LABELS,
  WEEKDAY_LONG,
  WEEKDAY_SHORT,
  WEEKDAYS,
} from '../lib/constants'
import type { SideType, Weekday } from '../lib/types'

const SIDE_TYPES = Object.keys(SIDE_TYPE_LABELS) as SideType[]

/** «Deine Küche»: personal preferences. Every change is saved immediately. */
export function KitchenPage() {
  const settings = useUserSettings()
  const pantry = usePantry()
  const references = useReferenceAmounts()
  const ingredients = useIngredients()

  const header = <PageHeader title="Deine Küche" subtitle="So planst und kochst du. Änderungen sind sofort gespeichert." />
  const queries = [settings, pantry, references, ingredients]

  if (queries.some((q) => q.isPending)) {
    return (
      <>
        {header}
        <LoadingState />
      </>
    )
  }
  const error = queries.find((q) => q.error)?.error
  if (error || !settings.data || !pantry.data || !references.data || !ingredients.data) {
    return (
      <>
        {header}
        <ErrorState error={error} onRetry={() => queries.forEach((q) => void q.refetch())} />
      </>
    )
  }

  return (
    <>
      {header}
      <div className="flex flex-col gap-4">
        <PlanningSection settings={settings.data} />
        <SideDishSection references={references.data} />
        <PantrySection pantry={pantry.data} ingredients={ingredients.data} />
        <NutritionSourceSection />
        <AccountSection />
      </div>
    </>
  )
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card>
      <h2 className="text-lg font-extrabold">{title}</h2>
      {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
      <div className="mt-4">{children}</div>
    </Card>
  )
}

function SaveError({ show }: { show: boolean }) {
  if (!show) return null
  return (
    <div className="mt-4">
      <Notice tone="warning" title="Nicht gespeichert">
        Prüfe deine Verbindung und versuche es nochmals.
      </Notice>
    </div>
  )
}

function PlanningSection({ settings }: { settings: UserSettings }) {
  const update = useUpdateSettings()
  const sortedCookingDays = [...settings.cooking_days].sort((a, b) => a - b)

  function toggleCookingDay(day: Weekday) {
    const active = settings.cooking_days.includes(day)
    if (active && settings.cooking_days.length === 1) return // at least one cooking day
    const cookingDays = active ? settings.cooking_days.filter((d) => d !== day) : [...settings.cooking_days, day]
    update.mutate({
      cooking_days: cookingDays.sort((a, b) => a - b),
      short_days: settings.short_days.filter((d) => cookingDays.includes(d)),
    })
  }

  function toggleShortDay(day: Weekday) {
    const shortDays = settings.short_days.includes(day)
      ? settings.short_days.filter((d) => d !== day)
      : [...settings.short_days, day]
    update.mutate({ short_days: shortDays.sort((a, b) => a - b) })
  }

  return (
    <>
      <Section title="Portionen" description="So viele Portionen plant die App pro Gericht. Pro Woche änderbar.">
        <PortionStepper
          value={settings.default_portions}
          min={MIN_PORTIONS}
          max={MAX_PORTIONS}
          onChange={(value) => update.mutate({ default_portions: value })}
        />
      </Section>

      <Section
        title="Proteinbedarf pro Tag"
        description="Faustregel: 0.8 g pro kg Körpergewicht, bei viel Sport 1.2 bis 1.6 g. Daraus rechnet die App den Anteil pro Portion."
      >
        <NumberStepper
          value={settings.protein_target_g}
          min={20}
          max={300}
          step={5}
          format={(n) => `${n} g`}
          decreaseLabel="Proteinbedarf: 5 g weniger"
          increaseLabel="Proteinbedarf: 5 g mehr"
          onChange={(value) => update.mutate({ protein_target_g: value })}
        />
      </Section>

      <Section title="Einkaufstag" description="Frische Zutaten plant die App kurz nach diesem Tag ein.">
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((day) => (
            <ToggleChip
              key={day}
              pressed={settings.shopping_day === day}
              onToggle={() => update.mutate({ shopping_day: day })}
              label={WEEKDAY_LONG[day]}
            >
              {WEEKDAY_SHORT[day]}
            </ToggleChip>
          ))}
        </div>
      </Section>

      <Section title="Kochtage" description="Vorschlag für jede neue Woche. Beim Planen kannst du sie anpassen.">
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((day) => (
            <ToggleChip
              key={day}
              pressed={settings.cooking_days.includes(day)}
              onToggle={() => toggleCookingDay(day)}
              label={WEEKDAY_LONG[day]}
            >
              {WEEKDAY_SHORT[day]}
            </ToggleChip>
          ))}
        </div>
        <h3 className="mt-5 font-bold">Wenig Zeit</h3>
        <p className="mt-1 text-sm text-ink-muted">An diesen Tagen landen die schnellsten Rezepte.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {sortedCookingDays.map((day) => (
            <ToggleChip
              key={day}
              tone="primary"
              pressed={settings.short_days.includes(day)}
              onToggle={() => toggleShortDay(day)}
              label={`${WEEKDAY_LONG[day]}: wenig Zeit`}
            >
              <ClockIcon className="size-4" />
              {WEEKDAY_SHORT[day]}
            </ToggleChip>
          ))}
        </div>
        <SaveError show={update.isError} />
      </Section>
    </>
  )
}

function SideDishSection({ references }: { references: ReferenceAmounts }) {
  const setReference = useSetReferenceAmount()
  return (
    <Section
      title="Beilagen pro Portion"
      description="Ungekocht gewogen. Ohne eigenen Wert gilt die Menge aus dem Rezept."
    >
      <ul className="divide-y divide-line">
        {SIDE_TYPES.map((sideType) => {
          const grams = references[sideType]
          return (
            <li key={sideType} className="flex min-h-14 items-center justify-between gap-3 py-2">
              <span className="font-semibold">{SIDE_TYPE_LABELS[sideType]}</span>
              {grams === undefined ? (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-ink-muted">Wie im Rezept</span>
                  <Button
                    variant="secondary"
                    className="min-h-11 px-4 text-sm"
                    onClick={() => setReference.mutate({ sideType, grams: SIDE_TYPE_DEFAULT_GRAMS[sideType] })}
                    aria-label={`${SIDE_TYPE_LABELS[sideType]}: eigene Menge festlegen`}
                  >
                    Festlegen
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-1">
                  <NumberStepper
                    value={grams}
                    min={10}
                    max={1000}
                    step={10}
                    format={(n) => `${n} g`}
                    decreaseLabel={`${SIDE_TYPE_LABELS[sideType]}: 10 g weniger`}
                    increaseLabel={`${SIDE_TYPE_LABELS[sideType]}: 10 g mehr`}
                    onChange={(value) => setReference.mutate({ sideType, grams: value })}
                  />
                  <button
                    type="button"
                    onClick={() => setReference.mutate({ sideType, grams: null })}
                    aria-label={`${SIDE_TYPE_LABELS[sideType]}: wieder wie im Rezept`}
                    className="flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-ink/5"
                  >
                    <CloseIcon className="size-5" />
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <SaveError show={setReference.isError} />
    </Section>
  )
}

function PantrySection({ pantry, ingredients }: { pantry: PantryEntry[]; ingredients: IngredientOption[] }) {
  const toggle = useTogglePantryItem()
  const inPantry = new Set(pantry.map((p) => p.ingredient_id))
  const byId = new Map(ingredients.map((i) => [i.id, i]))
  const available = ingredients.filter((i) => !inPantry.has(i.id))

  return (
    <Section
      title="Vorrat"
      description="Hast du meistens zu Hause. In der Einkaufsliste steht es eingeklappt unter «Vorrat checken»."
    >
      {pantry.length === 0 ? (
        <p className="text-sm text-ink-muted">Noch nichts im Vorrat.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {pantry.map((entry) => {
            const ingredient = byId.get(entry.ingredient_id) ?? { id: entry.ingredient_id, name: entry.name, category: 'sonstiges' as const }
            return (
              <li
                key={entry.ingredient_id}
                className="inline-flex min-h-11 items-center rounded-full bg-surface pl-4 text-sm font-semibold ring-1 ring-line"
              >
                {entry.name}
                <button
                  type="button"
                  onClick={() => toggle.mutate({ ingredient, inPantry: false })}
                  aria-label={`${entry.name} aus dem Vorrat entfernen`}
                  className="flex size-11 items-center justify-center rounded-full text-ink-muted hover:text-ink"
                >
                  <CloseIcon className="size-4" />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <label className="mt-4 flex flex-col gap-2">
        <span className="text-sm font-bold">Zutat hinzufügen</span>
        <select
          value=""
          onChange={(e) => {
            const ingredient = byId.get(e.target.value)
            if (ingredient) toggle.mutate({ ingredient, inPantry: true })
          }}
          className="min-h-12 rounded-2xl bg-surface px-3 text-base ring-1 ring-line outline-none focus:ring-2 focus:ring-ink"
        >
          <option value="">Auswählen …</option>
          {CATEGORY_ORDER.map((category) => {
            const options = available.filter((i) => i.category === category)
            if (options.length === 0) return null
            return (
              <optgroup key={category} label={CATEGORY_LABELS[category]}>
                {options.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </optgroup>
            )
          })}
        </select>
      </label>
      <SaveError show={toggle.isError} />
    </Section>
  )
}

function NutritionSourceSection() {
  return (
    <Section title="Nährwerte">
      <p className="text-sm leading-relaxed text-ink-muted">
        Die Nährwerte stammen aus der{' '}
        <a href={NUTRITION_SOURCE.url} target="_blank" rel="noreferrer" className="font-semibold text-ink underline underline-offset-2">
          {NUTRITION_SOURCE.name}
        </a>{' '}
        des Bundesamts für Lebensmittelsicherheit und Veterinärwesen BLV (Version {NUTRITION_SOURCE.version}). Fehlt
        eine Zutat dort, ist der Wert geschätzt. Alle Angaben pro Portion sind gerundet und gelten als ca.-Werte.
      </p>
    </Section>
  )
}

function AccountSection() {
  const { user, signOut } = useAuth()
  // Test phase: the app signs in by itself, signing out would only bring up the login page.
  if (AUTO_LOGIN_EMAIL) {
    return (
      <Section title="Konto">
        <p className="text-sm text-ink-muted">
          Testphase: Login ist ausgeschaltet. Alle Geräte nutzen das Testkonto {user?.email}.
        </p>
      </Section>
    )
  }
  return (
    <Section title="Konto">
      <p className="text-sm text-ink-muted">Angemeldet als {user?.email}</p>
      <Button variant="secondary" className="mt-4" onClick={() => void signOut()}>
        Abmelden
      </Button>
    </Section>
  )
}
