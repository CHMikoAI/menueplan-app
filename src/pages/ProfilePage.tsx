import { useId, useState, type ReactNode } from 'react'
import { AUTO_LOGIN_EMAIL } from '../auth/autoLogin'
import { useAuth } from '../auth/useAuth'
import { AlertIcon, ChevronRightIcon } from '../components/icons'
import { Chip, NumberStepper, PortionStepper, ToggleChip } from '../components/recipe'
import { Button, Card, ErrorState, LoadingState, Notice, PageHeader, Sheet } from '../components/ui'
import { MAX_PORTIONS, MIN_PORTIONS } from '../data/plans'
import {
  useReferenceAmounts,
  useSetReferenceAmount,
  useUpdateSettings,
  useUserSettings,
  type ReferenceAmounts,
  type UserSettings,
} from '../data/settings'
import { NUTRITION_SOURCE, WEEKDAY_LONG, WEEKDAY_SHORT, WEEKDAYS } from '../lib/constants'
import {
  BODY_WEIGHT_RANGE,
  PROTEIN_PER_KG,
  PROTEIN_TARGET_RANGE,
  PROTEIN_TARGET_STEP,
  dailyProteinTarget,
  parseBodyWeight,
  stepProteinTarget,
} from '../lib/protein'
import { REFERENCE_GRAMS_RANGE, REFERENCE_TYPE_ORDER, REFERENCE_TYPES } from '../lib/references'
import type { ActivityLevel, ReferenceType } from '../lib/types'
import { formatNumber } from '../lib/units'

/** «Profil»: personal preferences. Every change is saved immediately. */
export function ProfilePage() {
  const settings = useUserSettings()
  const references = useReferenceAmounts()

  const header = <PageHeader title="Profil" subtitle="Änderungen sind sofort gespeichert." />
  const queries = [settings, references]

  if (queries.some((q) => q.isPending)) {
    return (
      <>
        {header}
        <LoadingState />
      </>
    )
  }
  const error = queries.find((q) => q.error)?.error
  if (error || !settings.data || !references.data) {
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
        <PortionsSection settings={settings.data} />
        <ProteinSection settings={settings.data} />
        <ShoppingDaySection settings={settings.data} />
        <ReferenceSection references={references.data} />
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

function PortionsSection({ settings }: { settings: UserSettings }) {
  const update = useUpdateSettings()
  return (
    <Section title="Portionen" description="So viele Portionen plant die App pro Gericht. Pro Woche änderbar.">
      <PortionStepper
        value={settings.default_portions}
        min={MIN_PORTIONS}
        max={MAX_PORTIONS}
        onChange={(value) => update.mutate({ default_portions: value })}
      />
      <SaveError show={update.isError} />
    </Section>
  )
}

const ACTIVITY_LABELS: Record<ActivityLevel, string> = { normal: 'Normal', sport: 'Sport' }

/**
 * Protein target, simple by default: the result on top (the same lime tile as in a recipe),
 * below only body weight and activity. An own value is the exception, behind «Wert selbst
 * festlegen»; while it applies, the tile becomes a stepper and weight and activity step back.
 */
function ProteinSection({ settings }: { settings: UserSettings }) {
  const update = useUpdateSettings()
  const target = dailyProteinTarget(settings)
  const [editing, setEditing] = useState(false)
  const ownMode = editing || target.source === 'own'
  const perKg = formatNumber(PROTEIN_PER_KG[settings.activity_level])

  const basis = ownMode
    ? 'Eigener Wert'
    : target.source === 'body_weight'
      ? `${settings.body_weight_kg} kg × ${perKg} g pro kg`
      : 'Standardwert, bis du dein Gewicht eingibst'

  // Changing the value makes it the own target; landing on the computed value removes it again.
  function changeTarget(direction: 'up' | 'down') {
    // Stays in this mode, also when the value lands on the computed one, so the stepper does not vanish.
    setEditing(true)
    const next = stepProteinTarget(target.grams, direction)
    update.mutate({ protein_target_g: next === target.computedGrams ? null : next })
  }

  return (
    <Section title="Proteinbedarf" description="Für «% Tagesbedarf» in den Rezepten.">
      <div className="rounded-2xl bg-accent p-4 text-on-accent">
        <p className="text-xs font-bold tracking-wide uppercase">Pro Tag</p>
        {ownMode ? (
          <div className="mt-2">
            <NumberStepper
              value={target.grams}
              min={PROTEIN_TARGET_RANGE.min}
              max={PROTEIN_TARGET_RANGE.max}
              step={PROTEIN_TARGET_STEP}
              format={(n) => <span className="px-2 text-xl font-extrabold">{n} g</span>}
              decreaseLabel="Proteinbedarf: weniger"
              increaseLabel="Proteinbedarf: mehr"
              onChange={(value) => changeTarget(value > target.grams ? 'up' : 'down')}
            />
          </div>
        ) : (
          <p className="mt-0.5 text-4xl font-extrabold tracking-tight tabular-nums">{target.grams} g</p>
        )}
        <p className="mt-1.5 text-sm">{basis}</p>
      </div>

      {ownMode ? (
        <button
          type="button"
          onClick={() => {
            setEditing(false)
            if (target.source === 'own') update.mutate({ protein_target_g: null })
          }}
          className="mt-2 min-h-11 text-sm font-semibold text-ink-muted underline underline-offset-2 hover:text-ink"
        >
          Zurück auf berechnete {target.computedGrams} g
        </button>
      ) : (
        <>
          <div className="mt-2">
            <WeightField
              key={settings.body_weight_kg ?? 'none'}
              value={settings.body_weight_kg}
              onSave={(kg) => update.mutate({ body_weight_kg: kg })}
            />
          </div>
          <div className="flex min-h-14 items-center justify-between gap-3">
            <span className="font-semibold">Aktivität</span>
            <div className="flex gap-2">
              {(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((level) => (
                <ToggleChip
                  key={level}
                  pressed={settings.activity_level === level}
                  onToggle={() => update.mutate({ activity_level: level })}
                >
                  {ACTIVITY_LABELS[level]}
                </ToggleChip>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="min-h-11 text-sm font-semibold text-ink-muted underline underline-offset-2 hover:text-ink"
          >
            Wert selbst festlegen
          </button>
        </>
      )}
      <SaveError show={update.isError} />
    </Section>
  )
}

/** Body weight in whole kg, saved when the field is left. Empty means no weight. */
function WeightField({ value, onSave }: { value: number | null; onSave: (kg: number | null) => void }) {
  const inputId = useId()
  const errorId = useId()
  const [draft, setDraft] = useState(value === null ? '' : String(value))
  const [invalid, setInvalid] = useState(false)

  function commit() {
    const parsed = parseBodyWeight(draft)
    if (!parsed.valid) {
      setInvalid(true)
      return
    }
    setDraft(parsed.kg === null ? '' : String(parsed.kg))
    if (parsed.kg !== value) onSave(parsed.kg)
  }

  return (
    <div>
      <div className="flex min-h-14 items-center justify-between gap-3">
        <label htmlFor={inputId} className="font-semibold">
          Körpergewicht
        </label>
        <div className="flex items-center gap-2">
          <input
            id={inputId}
            type="text"
            inputMode="numeric"
            enterKeyHint="done"
            autoComplete="off"
            placeholder="–"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value)
              setInvalid(false)
            }}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
            aria-invalid={invalid}
            aria-describedby={invalid ? errorId : undefined}
            className="min-h-11 w-20 rounded-2xl bg-surface px-3 text-right text-base font-bold tabular-nums ring-1 ring-line outline-none focus:ring-2 focus:ring-ink"
          />
          <span className="text-ink-muted">kg</span>
        </div>
      </div>
      {invalid && (
        <p id={errorId} role="alert" className="flex items-center gap-1.5 pb-2 text-sm">
          <AlertIcon className="size-4 shrink-0 text-alert" />
          Gib ein Gewicht zwischen {BODY_WEIGHT_RANGE.min} und {BODY_WEIGHT_RANGE.max} kg ein.
        </p>
      )}
    </div>
  )
}

function ShoppingDaySection({ settings }: { settings: UserSettings }) {
  const update = useUpdateSettings()
  const day = settings.shopping_day
  return (
    <Section
      title="Einkaufstag"
      description="Frische Zutaten plant die App kurz nach dem Einkauf ein. Bei «Flexibel» gilt der erste Kochtag."
    >
      <div className="flex flex-wrap gap-2">
        <ToggleChip pressed={day === null} onToggle={() => update.mutate({ shopping_day: null })}>
          Flexibel
        </ToggleChip>
        {WEEKDAYS.map((weekday) => (
          <ToggleChip
            key={weekday}
            pressed={day === weekday}
            onToggle={() => update.mutate({ shopping_day: day === weekday ? null : weekday })}
            label={WEEKDAY_LONG[weekday]}
          >
            {WEEKDAY_SHORT[weekday]}
          </ToggleChip>
        ))}
      </div>
      <SaveError show={update.isError} />
    </Section>
  )
}

function ReferenceSection({ references }: { references: ReferenceAmounts }) {
  const setReference = useSetReferenceAmount()
  const [open, setOpen] = useState<ReferenceType | null>(null)

  function change(type: ReferenceType, grams: number | null) {
    // The standard is not stored as an own value, so it follows later changes of the standard.
    const own = grams === REFERENCE_TYPES[type].standardGrams ? null : grams
    setReference.mutate({ referenceType: type, grams: own })
  }

  return (
    <Section
      title="Referenzwerte pro Portion"
      description="Gramm pro Portion, ungekocht. Gelten für alle ähnlichen Rezepte."
    >
      <ul className="-mx-2 divide-y divide-line">
        {REFERENCE_TYPE_ORDER.map((type) => {
          const { label, standardGrams } = REFERENCE_TYPES[type]
          const own = references[type]
          return (
            <li key={type}>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setOpen(type)}
                className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl px-2 py-2 text-left transition hover:bg-ink/5"
              >
                <span className="min-w-0">
                  <span className="block font-semibold">{label}</span>
                  {own !== undefined && <span className="block text-sm text-ink-muted">Standard: {standardGrams} g</span>}
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  {own !== undefined ? (
                    <Chip tone="accent">{own} g</Chip>
                  ) : (
                    <span className="text-sm text-ink-muted tabular-nums">{standardGrams} g</span>
                  )}
                  <ChevronRightIcon className="size-5 text-ink-muted" />
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <SaveError show={setReference.isError} />

      {open && (
        <ReferenceSheet
          type={open}
          own={references[open]}
          onChange={(grams) => change(open, grams)}
          onClose={() => setOpen(null)}
        />
      )}
    </Section>
  )
}

function ReferenceSheet({
  type,
  own,
  onChange,
  onClose,
}: {
  type: ReferenceType
  own: number | undefined
  onChange: (grams: number | null) => void
  onClose: () => void
}) {
  const { label, scope, standardGrams, step } = REFERENCE_TYPES[type]
  const grams = own ?? standardGrams
  return (
    <Sheet open onClose={onClose} title={label}>
      <p className="px-1 text-sm text-ink-muted">{scope} Gramm pro Portion, ungekocht.</p>
      <div className="mt-6 flex justify-center">
        <NumberStepper
          value={grams}
          min={REFERENCE_GRAMS_RANGE.min}
          max={REFERENCE_GRAMS_RANGE.max}
          step={step}
          format={(n) => `${n} g`}
          decreaseLabel={`${label}: ${step} g weniger`}
          increaseLabel={`${label}: ${step} g mehr`}
          onChange={onChange}
        />
      </div>
      <div className="mt-5 flex min-h-12 items-center justify-center pb-2">
        {own === undefined ? (
          <p className="text-sm text-ink-muted">Das ist der Standard.</p>
        ) : (
          <Button variant="secondary" onClick={() => onChange(null)}>
            Standard verwenden ({standardGrams} g)
          </Button>
        )}
      </div>
    </Sheet>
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
        <p className="text-sm text-ink-muted">Testphase ohne Login: Alle Geräte teilen dieselben Daten.</p>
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
