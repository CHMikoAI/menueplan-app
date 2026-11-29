import { createBrowserRouter, Navigate } from 'react-router'
import { AppShell } from './components/AppShell'
import { NotFoundPage } from './pages/NotFoundPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { SettingsPage } from './pages/SettingsPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/woche" replace /> },
      {
        path: 'woche',
        element: <PlaceholderPage title="Woche" text="Hier planst du bald deine Woche." />,
      },
      {
        path: 'einkauf',
        element: <PlaceholderPage title="Einkauf" text="Hier erscheint bald deine Einkaufsliste." />,
      },
      {
        path: 'rezepte',
        element: <PlaceholderPage title="Rezepte" text="Hier findest du bald alle Rezepte." />,
      },
      { path: 'einstellungen', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
