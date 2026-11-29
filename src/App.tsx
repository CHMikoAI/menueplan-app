import { RouterProvider } from 'react-router'
import { useAuth } from './auth/useAuth'
import { LoadingState } from './components/ui'
import { LoginPage } from './pages/LoginPage'
import { router } from './router'

/** Without a session only the login screen is reachable. */
export function App() {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <LoadingState />
      </div>
    )
  }

  if (!session) return <LoginPage />

  return <RouterProvider router={router} />
}
