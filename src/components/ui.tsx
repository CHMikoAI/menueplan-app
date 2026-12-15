import { useEffect, useId, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { AlertIcon } from './icons'

type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost'

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:brightness-110',
  accent: 'bg-accent text-on-accent hover:brightness-95',
  secondary: 'bg-card text-ink ring-1 ring-line hover:bg-ink/5',
  ghost: 'text-ink hover:bg-ink/5',
}

/** `iconOnly`: a square 48 px button for a single icon (give it an `aria-label`). */
export function Button({
  variant = 'primary',
  block = false,
  iconOnly = false,
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; block?: boolean; iconOnly?: boolean }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl text-base font-bold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 ${iconOnly ? 'w-12 shrink-0' : 'px-5'} ${BUTTON_VARIANTS[variant]} ${block ? 'w-full' : ''} ${className}`}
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

/** Bottom sheet over the page (closes on backdrop tap, Escape or «Schliessen»). */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
}) {
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-surface px-4 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
      >
        <div className="mb-4 flex items-center justify-between gap-3 px-1">
          <h2 id={titleId} className="text-xl font-extrabold">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="min-h-11 rounded-full px-4 font-bold ring-1 ring-line" autoFocus>
            Schliessen
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
