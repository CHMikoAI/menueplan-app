import type { ReactNode } from 'react'
import { FRESHNESS_LABELS, PROTEIN_SOURCE_LABELS } from '../lib/constants'
import type { Freshness, ProteinSource } from '../lib/types'
import { formatQuantity, type Quantity } from '../lib/units'
import { CheckIcon, ClockIcon, MinusIcon, PersonIcon, PlusIcon } from './icons'

/** Placeholder look per protein source until recipes have photos. */
const TILE_STYLES: Record<ProteinSource, { className: string; emoji: string }> = {
  fisch: { className: 'bg-primary', emoji: '🐟' },
  gefluegel: { className: 'bg-accent', emoji: '🐔' },
  rind: { className: 'bg-alert/80', emoji: '🥩' },
  schwein: { className: 'bg-alert/45', emoji: '🥓' },
  huelsenfruechte: { className: 'bg-accent/45', emoji: '🫘' },
  eier_milch: { className: 'bg-ink/10', emoji: '🍳' },
}

type TileRecipe = { title: string; image_url: string | null; protein_source: ProteinSource }

export function RecipeTile({
  recipe,
  className = '',
  emojiClassName = 'text-4xl',
}: {
  recipe: TileRecipe
  className?: string
  emojiClassName?: string
}) {
  if (recipe.image_url) {
    return <img src={recipe.image_url} alt="" className={`object-cover ${className}`} loading="lazy" />
  }
  const style = TILE_STYLES[recipe.protein_source]
  return (
    <div className={`flex items-center justify-center ${style.className} ${className}`} aria-hidden="true">
      <span className={emojiClassName}>{style.emoji}</span>
    </div>
  )
}

export function Chip({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'accent' }) {
  const toneClass = tone === 'accent' ? 'bg-accent text-on-accent' : 'bg-surface text-ink ring-1 ring-line'
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${toneClass}`}>
      {children}
    </span>
  )
}

export type RecipeSummary = TileRecipe & {
  active_minutes: number
  freshness: Freshness
}

/** Meta line: active time, protein per portion and protein source. */
export function RecipeMeta({ recipe, protein }: { recipe: RecipeSummary; protein: number | null }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-ink-muted">
      <span className="inline-flex items-center gap-1">
        <ClockIcon className="size-4" />
        {recipe.active_minutes} Min aktiv
      </span>
      {protein !== null && <span className="font-semibold text-ink">ca. {protein} g Protein</span>}
      <Chip>{PROTEIN_SOURCE_LABELS[recipe.protein_source]}</Chip>
    </div>
  )
}

export function RecipeCardBody({ recipe, protein }: { recipe: RecipeSummary; protein: number | null }) {
  return (
    <div className="flex gap-4">
      <RecipeTile recipe={recipe} className="size-24 shrink-0 rounded-2xl" />
      <div className="min-w-0 flex-1 py-0.5">
        <h3 className="line-clamp-3 leading-snug font-bold">{recipe.title}</h3>
        <div className="mt-2">
          <RecipeMeta recipe={recipe} protein={protein} />
        </div>
      </div>
    </div>
  )
}

/** Compact recipe line for lists: small tile, title, one meta line (time · protein). */
export function RecipeRow({
  recipe,
  protein,
  trailing,
}: {
  recipe: RecipeSummary
  protein: number | null
  trailing?: ReactNode
}) {
  return (
    <div className="flex items-center gap-3">
      <RecipeTile recipe={recipe} className="size-14 shrink-0 rounded-2xl" emojiClassName="text-2xl" />
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2 leading-snug font-bold">{recipe.title}</h3>
        <p className="mt-0.5 text-sm text-ink-muted">
          {recipe.active_minutes} Min{protein !== null && ` · ca. ${protein} g Protein`}
        </p>
      </div>
      {trailing}
    </div>
  )
}

/** Recipe card that can be selected (multi-select). */
export function SelectableRecipeCard({
  recipe,
  protein,
  selected,
  onToggle,
}: {
  recipe: RecipeSummary
  protein: number | null
  selected: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={`relative w-full rounded-3xl bg-card p-3 text-left shadow-sm transition active:scale-[0.99] ${
        selected ? 'ring-[3px] ring-primary' : 'ring-1 ring-line'
      }`}
    >
      <div className="pr-8">
        <RecipeCardBody recipe={recipe} protein={protein} />
      </div>
      <span
        className={`absolute top-2 right-2 flex size-8 items-center justify-center rounded-full transition ${
          selected ? 'bg-accent text-on-accent' : 'bg-surface text-transparent ring-1 ring-line'
        }`}
        aria-hidden="true"
      >
        <CheckIcon className="size-5" strokeWidth={3} />
      </span>
      <span className="sr-only">{selected ? 'ausgewählt' : 'nicht ausgewählt'}</span>
      <span className="sr-only">{FRESHNESS_LABELS[recipe.freshness]}</span>
    </button>
  )
}

/** −/+ stepper used for portions, grams and similar numbers (one look everywhere). */
export function NumberStepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  format,
  decreaseLabel,
  increaseLabel,
  disabled = false,
}: {
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step?: number
  format: (value: number) => ReactNode
  decreaseLabel: string
  increaseLabel: string
  disabled?: boolean
}) {
  const buttonClass =
    'flex size-11 items-center justify-center rounded-full transition hover:bg-ink/5 active:scale-95 disabled:opacity-30'
  return (
    <div className="inline-flex items-center rounded-full bg-surface ring-1 ring-line">
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(Math.max(min, value - step))}
        disabled={disabled || value <= min}
        aria-label={decreaseLabel}
      >
        <MinusIcon className="size-5" />
      </button>
      <span className="flex min-w-12 items-center justify-center gap-1 px-1 text-sm font-bold tabular-nums" aria-live="polite">
        {format(value)}
      </span>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(Math.min(max, value + step))}
        disabled={disabled || value >= max}
        aria-label={increaseLabel}
      >
        <PlusIcon className="size-5" />
      </button>
    </div>
  )
}

/** Portions stepper. `compact` shows a person icon instead of the word, for narrow cards. */
export function PortionStepper({
  value,
  onChange,
  min = 1,
  max = 12,
  disabled = false,
  compact = false,
}: {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  disabled?: boolean
  compact?: boolean
}) {
  const label = (n: number) => `${n} ${n === 1 ? 'Portion' : 'Portionen'}`
  return (
    <NumberStepper
      value={value}
      onChange={onChange}
      min={min}
      max={max}
      disabled={disabled}
      format={(n) =>
        compact ? (
          <>
            <PersonIcon className="size-4" aria-hidden="true" />
            {n}
            <span className="sr-only">{n === 1 ? ' Portion' : ' Portionen'}</span>
          </>
        ) : (
          label(n)
        )
      }
      decreaseLabel="Eine Portion weniger"
      increaseLabel="Eine Portion mehr"
    />
  )
}

/** Toggle chip for weekdays and similar options. */
export function ToggleChip({
  pressed,
  onToggle,
  children,
  label,
  tone = 'accent',
}: {
  pressed: boolean
  onToggle: () => void
  children: ReactNode
  label?: string
  tone?: 'accent' | 'primary'
}) {
  const pressedClass = tone === 'accent' ? 'bg-accent text-on-accent ring-accent' : 'bg-primary text-on-primary ring-primary'
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      onClick={onToggle}
      className={`inline-flex min-h-11 min-w-12 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-bold ring-1 transition active:scale-95 ${
        pressed ? pressedClass : 'bg-card text-ink ring-line hover:bg-ink/5'
      }`}
    >
      {children}
    </button>
  )
}

type ScaledIngredientLine = {
  id: string
  ingredient_id: string
  note: string | null
  ingredient: { name: string }
  scaled: Quantity
}

/** Scaled ingredient list with a «Vorrat» marker for pantry items. */
export function ScaledIngredientList({
  lines,
  pantryIds,
}: {
  lines: readonly ScaledIngredientLine[]
  pantryIds: ReadonlySet<string>
}) {
  return (
    <ul className="divide-y divide-line rounded-3xl bg-card px-5 ring-1 ring-line">
      {lines.map((line) => (
        <li key={line.id} className="flex items-baseline gap-4 py-3">
          <span className="w-20 shrink-0 font-bold tabular-nums">{formatQuantity(line.scaled)}</span>
          <span className="min-w-0 flex-1">
            {line.ingredient.name}
            {line.note && <span className="text-ink-muted">, {line.note}</span>}
          </span>
          {pantryIds.has(line.ingredient_id) && (
            <span className="shrink-0 text-xs font-semibold text-ink-muted">Vorrat</span>
          )}
        </li>
      ))}
    </ul>
  )
}
