import { useEffect, useId, useState, type FormEvent } from 'react'
import { AUTO_LOGIN_EMAIL } from '../auth/autoLogin'
import { Button, Card } from '../components/ui'
import { APP_NAME } from '../config'
import { supabase } from '../data/supabase'

type AuthError = { message: string; status?: number; code?: string }
type Feedback = { tone: 'error' | 'info'; text: string }
type Pending = 'send' | 'verify' | null

/** Supabase sends 6 digits by default; the length is configurable up to 10. */
const MIN_CODE_LENGTH = 6
const MAX_CODE_LENGTH = 10

const TOO_MANY_ATTEMPTS = 'Zu viele Versuche. Warte kurz und versuche es dann nochmals.'
const WRONG_CODE = 'Der Code stimmt nicht oder ist abgelaufen. Prüfe ihn oder lass dir einen neuen senden.'

/** Errors Supabase puts into the URL hash when a magic link is invalid or expired. */
function readLinkError(): string | null {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const code = params.get('error_code')
  if (!code && !params.get('error')) return null
  if (code === 'otp_expired') return 'Der Login-Link ist abgelaufen oder wurde schon benutzt. Fordere einen neuen Code an.'
  return 'Der Login-Link hat nicht funktioniert. Fordere einen neuen Code an.'
}

function isRateLimited(error: AuthError): boolean {
  return error.status === 429 || error.code === 'over_email_send_rate_limit' || error.code === 'over_request_rate_limit'
}

function sendErrorMessage(error: AuthError): string {
  if (isRateLimited(error)) return TOO_MANY_ATTEMPTS
  if (error.code === 'otp_disabled' || error.code === 'signup_disabled' || /signups not allowed/i.test(error.message)) {
    return 'Für diese E-Mail-Adresse gibt es noch keinen Zugang.'
  }
  return 'Der Code konnte nicht gesendet werden. Prüfe die E-Mail-Adresse und versuche es nochmals.'
}

/** Sends the login mail (code and magic link). Self-registration is disabled: only existing users get one. */
async function sendLoginMail(email: string): Promise<AuthError | null> {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: window.location.origin },
  })
  return error
}

const subtleButtonClass = 'min-h-11 px-3 text-sm font-semibold text-ink-muted hover:text-ink disabled:opacity-40'

/**
 * Login in two steps: e-mail, then the code from the mail. The code also works in the iPhone
 * home-screen app, which does not share its storage with Safari, where the magic link opens.
 */
export function LoginPage() {
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [pending, setPending] = useState<Pending>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(() => {
    const linkError = readLinkError()
    if (linkError) return { tone: 'error', text: linkError }
    // In the test phase this page only shows up when the automatic sign-in failed.
    if (AUTO_LOGIN_EMAIL) {
      return { tone: 'error', text: 'Die automatische Anmeldung hat nicht geklappt. Lade die Seite neu oder prüfe die Zugangsdaten in Vercel.' }
    }
    return null
  })
  const hintId = useId()

  // Remove the error parameters from the URL once they have been shown.
  useEffect(() => {
    if (window.location.hash.includes('error')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }, [])

  async function sendCode(address: string) {
    setPending('send')
    setFeedback(null)
    const error = await sendLoginMail(address)
    setPending(null)
    if (error) {
      setFeedback({ tone: 'error', text: sendErrorMessage(error) })
      return
    }
    if (sentTo) setFeedback({ tone: 'info', text: 'Neuer Code ist unterwegs.' })
    setSentTo(address)
    setCode('')
  }

  function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const address = email.trim()
    if (address && !pending) void sendCode(address)
  }

  async function handleCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!sentTo || pending || code.length < MIN_CODE_LENGTH) return
    setPending('verify')
    setFeedback(null)
    const { data, error } = await supabase.auth.verifyOtp({ email: sentTo, token: code, type: 'email' })
    // On success the auth context switches to the app and this page unmounts.
    if (error || !data.session) {
      setFeedback({ tone: 'error', text: error && isRateLimited(error) ? TOO_MANY_ATTEMPTS : WRONG_CODE })
      setPending(null)
    }
  }

  function handleOtherEmail() {
    setSentTo(null)
    setCode('')
    setFeedback(null)
  }

  const feedbackBox = feedback && (
    <p
      className={`rounded-2xl p-3 text-sm ${feedback.tone === 'error' ? 'bg-alert/10' : 'bg-accent/25'}`}
      role={feedback.tone === 'error' ? 'alert' : 'status'}
    >
      {feedback.text}
    </p>
  )

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-8 flex flex-col items-center text-center">
        <img src="/icon.svg" alt="" className="mb-5 size-20" />
        <h1 className="text-4xl font-extrabold tracking-tight">{APP_NAME}</h1>
        <p className="mt-2 text-lg text-ink-muted">Was koche ich diese Woche?</p>
      </div>

      <Card>
        {sentTo ? (
          <form onSubmit={handleCodeSubmit} className="flex flex-col gap-4" noValidate>
            <div className="text-center">
              <p className="text-lg font-bold">Check deine E-Mails</p>
              <p id={hintId} className="mt-1 text-ink-muted">
                Wir haben dir einen Code an <span className="font-semibold wrap-break-word text-ink">{sentTo}</span> geschickt.
              </p>
            </div>
            <label className="flex flex-col gap-2">
              <span className="font-semibold">Code</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                autoFocus
                aria-describedby={hintId}
                value={code}
                // Digits only, so a pasted «123 456» or «Code: 123456» still works.
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, MAX_CODE_LENGTH))}
                className="min-h-14 rounded-2xl bg-surface px-4 text-center text-2xl font-bold tracking-[0.3em] tabular-nums ring-1 ring-line outline-none focus:ring-2 focus:ring-ink"
              />
            </label>
            {feedbackBox}
            <Button type="submit" block disabled={pending !== null || code.length < MIN_CODE_LENGTH}>
              {pending === 'verify' ? 'Wird geprüft …' : 'Anmelden'}
            </Button>
            <div className="-mb-2 flex flex-wrap justify-center gap-x-2">
              <button
                type="button"
                className={subtleButtonClass}
                onClick={() => void sendCode(sentTo)}
                disabled={pending !== null}
              >
                {pending === 'send' ? 'Wird gesendet …' : 'Neuen Code senden'}
              </button>
              <button type="button" className={subtleButtonClass} onClick={handleOtherEmail} disabled={pending !== null}>
                Andere E-Mail
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleEmailSubmit} className="flex flex-col gap-4" noValidate>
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
            {feedbackBox}
            <Button type="submit" block disabled={pending !== null || !email.trim()}>
              {pending === 'send' ? 'Wird gesendet …' : 'Login-Code senden'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  )
}
