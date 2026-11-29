import { useAuth } from '../auth/useAuth'
import { Button, Card, ErrorState, LoadingState, PageHeader } from '../components/ui'
import { usePantry, useUserSettings } from '../data/settings'
import { WEEKDAY_LONG, WEEKDAY_SHORT } from '../lib/constants'

/** Read-only overview for now. The settings UI follows in milestone 4. */
export function SettingsPage() {
  const { user, signOut } = useAuth()
  const settings = useUserSettings()
  const pantry = usePantry()

  return (
    <>
      <PageHeader title="Einstellungen" />

      <div className="flex flex-col gap-4">
        <Card>
          <h2 className="font-bold">Deine Standardwerte</h2>
          {settings.isPending ? (
            <LoadingState />
          ) : settings.isError ? (
            <ErrorState error={settings.error} onRetry={() => settings.refetch()} />
          ) : (
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-ink-muted">Portionen</dt>
              <dd className="font-semibold">{settings.data.default_portions}</dd>
              <dt className="text-ink-muted">Einkaufstag</dt>
              <dd className="font-semibold">{WEEKDAY_LONG[settings.data.shopping_day]}</dd>
              <dt className="text-ink-muted">Kochtage</dt>
              <dd className="font-semibold">{settings.data.cooking_days.map((d) => WEEKDAY_SHORT[d]).join(', ')}</dd>
              <dt className="text-ink-muted">Vorrat</dt>
              <dd className="font-semibold">
                {pantry.data ? pantry.data.map((p) => p.name).join(', ') || 'leer' : '…'}
              </dd>
            </dl>
          )}
          <p className="mt-4 text-sm text-ink-muted">Ändern kannst du diese Werte bald hier.</p>
        </Card>

        <Card>
          <h2 className="font-bold">Konto</h2>
          <p className="mt-1 text-sm text-ink-muted">Angemeldet als {user?.email}</p>
          <Button variant="secondary" className="mt-4" onClick={() => void signOut()}>
            Abmelden
          </Button>
        </Card>
      </div>
    </>
  )
}
