import { RouterProvider } from 'react-router'
import { AUTO_LOGIN_EMAIL } from './auth/autoLogin'
import { useAuth } from './auth/useAuth'
import { ErrorState, LoadingState } from './components/ui'
import { LoginPage } from './pages/LoginPage'
import { router } from './router'

/** Without a session only the login screen is reachable (in the test phase: a retry). */
export function App() {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <LoadingState />
      </div>
    )
  }

  if (!session) {
    if (!AUTO_LOGIN_EMAIL) return <LoginPage />
    // Test phase without login: no session means the automatic sign-in failed (offline, database paused).
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
        <ErrorState
          error={new Error('Keine Verbindung zur Datenbank. Versuche es in einem Moment nochmals.')}
          onRetry={() => window.location.reload()}
        />
      </div>
    )
  }

  return <RouterProvider router={router} />
}
