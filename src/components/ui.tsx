import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { AlertIcon } from './icons'

type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost'

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:brightness-110',
  accent: 'bg-accent text-on-accent hover:brightness-95',
  secondary: 'bg-card text-ink ring-1 ring-line hover:bg-ink/5',
  ghost: 'text-ink hover:bg-ink/5',
}

export function Button({
  variant = 'primary',
  block = false,
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; block?: boolean }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 text-base font-bold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 ${BUTTON_VARIANTS[variant]} ${block ? 'w-full' : ''} ${className}`}
      {...props}
    />
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl bg-card p-5 shadow-sm ring-1 ring-line ${className}`}>{children}</div>
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: ReactNode
  action?: ReactNode
}) {
  return (
    <header className="flex items-end justify-between gap-4 pt-6 pb-5">
      <div className="min-w-0">
        <h1 className="text-3xl leading-tight font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-ink-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  )
}

export function LoadingState({ label = 'Lädt …' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-ink-muted" role="status">
      <span className="size-5 animate-spin rounded-full border-[3px] border-line border-t-ink" />
      {label}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof Error ? error.message : 'Unbekannter Fehler'
  return (
    <Card className="my-6">
      <p className="font-bold">Das hat nicht geklappt.</p>
      <p className="mt-1 text-sm text-ink-muted">{message}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          Nochmals versuchen
        </Button>
      )}
    </Card>
  )
}

/** Highlighted hint box. Warnings use tomato as accent only, text stays in ink. */
export function Notice({
  tone = 'info',
  title,
  children,
}: {
  tone?: 'info' | 'warning'
  title?: string
  children?: ReactNode
}) {
  const toneClass =
    tone === 'warning' ? 'border-alert bg-alert/10' : 'border-accent bg-accent/25'
  return (
    <div className={`flex gap-3 rounded-2xl border-l-4 p-4 ${toneClass}`} role={tone === 'warning' ? 'alert' : 'note'}>
      {tone === 'warning' && <AlertIcon className="mt-0.5 size-5 shrink-0 text-alert" />}
      <div className="min-w-0 text-sm">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className={title ? 'mt-1' : ''}>{children}</div>}
      </div>
    </div>
  )
}

/** Two or more equal options, one selected (lime). Used e.g. for «Einfach / Detailliert». */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  label: string
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid gap-1 rounded-full bg-surface p-1 ring-1 ring-line"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={`min-h-11 rounded-full px-3 text-sm font-bold transition ${
              selected ? 'bg-accent text-on-accent shadow-sm' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
