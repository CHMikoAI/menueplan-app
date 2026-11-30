import type { ComponentType, SVGProps } from 'react'
import { STEP_ACTION_LABELS } from '../lib/constants'
import type { StepAction } from '../lib/types'
import { formatQuantity, type Quantity } from '../lib/units'
import { ClocheIcon, KnifeIcon, OvenIcon, PanIcon, PotIcon, ShakerIcon, SnowflakeIcon, WhiskIcon } from './icons'

const ACTION_ICONS: Record<StepAction, ComponentType<SVGProps<SVGSVGElement>>> = {
  ofen: OvenIcon,
  schneiden: KnifeIcon,
  braten: PanIcon,
  kochen: PotIcon,
  mischen: WhiskIcon,
  wuerzen: ShakerIcon,
  auftauen: SnowflakeIcon,
  anrichten: ClocheIcon,
}

/** Lime tile with the step's action icon and the step number. Without an action only the number shows. */
export function StepIcon({
  action,
  number,
  size = 'md',
}: {
  action: StepAction | null
  number: number
  size?: 'md' | 'lg'
}) {
  const Icon = action ? ACTION_ICONS[action] : null
  const box = size === 'lg' ? 'size-14' : 'size-11'
  return (
    <span className={`relative flex shrink-0 items-center justify-center rounded-2xl bg-accent text-on-accent ${box}`}>
      {Icon ? (
        <>
          <Icon className={size === 'lg' ? 'size-7' : 'size-6'} />
          <span className="sr-only">{STEP_ACTION_LABELS[action!]}</span>
          <span
            className="absolute -right-1.5 -bottom-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-[0.65rem] font-extrabold text-on-primary ring-2 ring-surface"
            aria-hidden="true"
          >
            {number}
          </span>
        </>
      ) : (
        <span className="font-extrabold">{number}</span>
      )}
    </span>
  )
}

type StepLine = { id: string; ingredient: { name: string }; scaled: Quantity }

/** Compact chips with the amounts a step needs (recipe detail). */
export function StepIngredientChips({ lines }: { lines: readonly StepLine[] }) {
  if (lines.length === 0) return null
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Zutaten für diesen Schritt">
      {lines.map((line) => (
        <li
          key={line.id}
          className="inline-flex items-baseline gap-1 rounded-full bg-surface px-2.5 py-1 text-sm ring-1 ring-line"
        >
          <span className="font-bold tabular-nums">{formatQuantity(line.scaled)}</span>
          <span>{line.ingredient.name}</span>
        </li>
      ))}
    </ul>
  )
}
