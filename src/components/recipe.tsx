import { useCallback, useState, type ReactNode } from 'react'
import { FRESHNESS_LABELS } from '../lib/constants'
import type { Freshness, ProteinSource } from '../lib/types'
import { formatQuantity, type Quantity } from '../lib/units'
import { CheckIcon, MinusIcon, PersonIcon, PlusIcon } from './icons'

/** Stand-in per protein source for a recipe without a photo (or whose photo does not load). */
const TILE_STYLES: Record<ProteinSource, { className: string; emoji: string }> = {
  fisch: { className: 'bg-primary', emoji: '🐟' },
  gefluegel: { className: 'bg-accent', emoji: '🐔' },
  rind: { className: 'bg-alert/80', emoji: '🥩' },
  schwein: { className: 'bg-alert/45', emoji: '🥓' },
  huelsenfruechte: { className: 'bg-accent/45', emoji: '🫘' },
  eier_milch: { className: 'bg-ink/10', emoji: '🍳' },
}

type TileRecipe = { title: string; image_url: string | null; protein_source: ProteinSource }

/**
 * The recipe photo, filling the box that `className` sizes (cropped, never stretched). A quiet
 * placeholder shows while it loads, then it fades in. Without a photo, or when it cannot be
 * loaded, the emoji tile of the protein source stands in. Decorative: the title is always next
 * to it. `priority` loads it at once and first (the photo at the top of the recipe page).
 */
export function RecipeTile({
  recipe,
  className = '',
  emojiClassName = 'text-4xl',
  priority = false,
}: {
  recipe: TileRecipe
  className?: string
  emojiClassName?: string
  priority?: boolean
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const url = recipe.image_url
  if (url && url !== failedUrl) {
    return (
      <div className={`overflow-hidden bg-ink/5 ${className}`}>
        <RecipePhoto key={url} url={url} priority={priority} onError={() => setFailedUrl(url)} />
      </div>
    )
  }
  const style = TILE_STYLES[recipe.protein_source]
  return (
    <div className={`flex items-center justify-center ${style.className} ${className}`} aria-hidden="true">
      <span className={emojiClassName}>{style.emoji}</span>
    </div>
  )
}

function RecipePhoto({ url, priority, onError }: { url: string; priority: boolean; onError: () => void }) {
  const [shown, setShown] = useState<'no' | 'fade' | 'at-once'>('no')
  // A photo the page already loaded is complete when it mounts: show it at once, without the
  // fade. The transition is only set together with the change to visible, so it never runs then.
  const checkComplete = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth > 0) setShown('at-once')
  }, [])
  const visibility = {
    no: 'opacity-0',
    fade: 'opacity-100 transition-opacity duration-300',
    'at-once': 'opacity-100',
  }[shown]
  return (
    <img
      ref={checkComplete}
      src={url}
      alt=""
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      onLoad={() => setShown((s) => (s === 'no' ? 'fade' : s))}
      onError={onError}
      className={`size-full object-cover ${visibility}`}
    />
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

/** The one meta line of a recipe in lists: active time and protein per portion. */
function RecipeMetaLine({ recipe, protein }: { recipe: RecipeSummary; protein: number | null }) {
  return (
    <p className="mt-1 text-sm text-ink-muted">
      {recipe.active_minutes} Min{protein !== null && ` · ${protein} g Protein`}
    </p>
  )
}

/**
 * Content of a recipe card: the photo across the top, title and one meta line below. The card
 * itself (link or button) brings `overflow-hidden rounded-3xl bg-card`, so the photo fills its top.
 */
export function RecipeCardBody({ recipe, protein }: { recipe: RecipeSummary; protein: number | null }) {
  return (
    <>
      <RecipeTile recipe={recipe} className="aspect-video w-full" emojiClassName="text-6xl" />
      <div className="px-4 pt-3 pb-4">
        <h3 className="line-clamp-3 text-lg leading-snug font-bold">{recipe.title}</h3>
        <RecipeMetaLine recipe={recipe} protein={protein} />
      </div>
    </>
  )
}

/** Compact recipe line: square photo, title, one meta line. `lg` for the days of the week. */
export function RecipeRow({
  recipe,
  protein,
  trailing,
  size = 'md',
}: {
  recipe: RecipeSummary
  protein: number | null
  trailing?: ReactNode
  size?: 'md' | 'lg'
}) {
  return (
    <div className="flex items-center gap-3">
      <RecipeTile
        recipe={recipe}
        className={`shrink-0 rounded-2xl ${size === 'lg' ? 'size-22 max-[359px]:size-18' : 'size-16'}`}
        emojiClassName={size === 'lg' ? 'text-4xl' : 'text-2xl'}
      />
      <div className="min-w-0 flex-1">
        <h3 className={`leading-snug font-bold ${size === 'lg' ? 'line-clamp-3' : 'line-clamp-2'}`}>{recipe.title}</h3>
        <RecipeMetaLine recipe={recipe} protein={protein} />
      </div>
      {trailing}
    </div>
  )
}

/** Photo card that can be selected (multi-select); the check sits on the photo. */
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
      className={`relative block h-full w-full overflow-hidden rounded-3xl bg-card text-left shadow-sm transition active:scale-[0.99] ${
        selected ? 'ring-[3px] ring-primary' : 'ring-1 ring-line'
      }`}
    >
      <RecipeCardBody recipe={recipe} protein={protein} />
      <span
        className={`absolute top-3 right-3 flex size-9 items-center justify-center rounded-full shadow-md transition ${
          selected ? 'bg-accent text-on-accent' : 'bg-card/85 text-transparent ring-1 ring-line backdrop-blur-sm'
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
