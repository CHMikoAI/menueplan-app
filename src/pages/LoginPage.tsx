import { useEffect, useState, type FormEvent } from 'react'
import { Button, Card } from '../components/ui'
import { APP_NAME } from '../config'
import { supabase } from '../data/supabase'

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent'; email: string } | { kind: 'error'; message: string }

/** Errors Supabase puts into the URL hash when a magic link is invalid or expired. */
function readLinkError(): string | null {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const code = params.get('error_code')
  if (!code && !params.get('error')) return null
  if (code === 'otp_expired') return 'Der Login-Link ist abgelaufen oder wurde schon benutzt. Fordere einen neuen an.'
  return 'Der Login-Link hat nicht funktioniert. Fordere einen neuen an.'
}

function toMessage(error: { message: string; status?: number; code?: string }): string {
  if (error.status === 429 || error.code === 'over_email_send_rate_limit') {
    return 'Zu viele Versuche. Warte kurz und versuche es dann nochmals.'
  }
  if (error.code === 'otp_disabled' || error.code === 'signup_disabled' || /signups not allowed/i.test(error.message)) {
    return 'Für diese E-Mail-Adresse gibt es noch keinen Zugang.'
  }
  return 'Der Link konnte nicht gesendet werden. Prüfe die E-Mail-Adresse und versuche es nochmals.'
}

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>(() => {
    const linkError = readLinkError()
    return linkError ? { kind: 'error', message: linkError } : { kind: 'idle' }
  })

  // Remove the error parameters from the URL once they have been shown.
  useEffect(() => {
    if (window.location.hash.includes('error')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const address = email.trim()
    if (!address) return
    setStatus({ kind: 'sending' })
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: {
        // Self-registration is disabled: only existing users get a link.
        shouldCreateUser: false,
        emailRedirectTo: window.location.origin,
      },
    })
    setStatus(error ? { kind: 'error', message: toMessage(error) } : { kind: 'sent', email: address })
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-8 flex flex-col items-center text-center">
        <img src="/icon.svg" alt="" className="mb-5 size-20" />
        <h1 className="text-4xl font-extrabold tracking-tight">{APP_NAME}</h1>
        <p className="mt-2 text-lg text-ink-muted">Was koche ich diese Woche?</p>
      </div>

      <Card>
        {status.kind === 'sent' ? (
          <div className="text-center" role="status">
            <p className="text-lg font-bold">Check deine E-Mails</p>
            <p className="mt-2 text-ink-muted">
              Wir haben einen Login-Link an <span className="font-semibold text-ink">{status.email}</span> geschickt.
              Öffne ihn auf diesem Gerät.
            </p>
            <Button variant="ghost" className="mt-4" onClick={() => setStatus({ kind: 'idle' })}>
              Andere E-Mail verwenden
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <label className="flex flex-col gap-2">
              <span className="font-semibold">E-Mail</span>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="du@beispiel.ch"
                className="min-h-12 rounded-2xl bg-surface px-4 text-base ring-1 ring-line outline-none focus:ring-2 focus:ring-ink"
              />
            </label>
            {status.kind === 'error' && (
              <p className="rounded-2xl bg-alert/10 p-3 text-sm" role="alert">
                {status.message}
              </p>
            )}
            <Button type="submit" block disabled={status.kind === 'sending' || !email.trim()}>
              {status.kind === 'sending' ? 'Wird gesendet …' : 'Login-Link senden'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  )
}
