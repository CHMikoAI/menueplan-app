import { createBrowserRouter, Navigate } from 'react-router'
import { AppShell } from './components/AppShell'
import { CookingPage } from './pages/CookingPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PlanWizardPage } from './pages/PlanWizardPage'
import { ProfilePage } from './pages/ProfilePage'
import { RecipeDetailPage } from './pages/RecipeDetailPage'
import { RecipesPage } from './pages/RecipesPage'
import { ShoppingPage } from './pages/ShoppingPage'
import { WeekPage } from './pages/WeekPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/woche" replace /> },
      { path: 'woche', element: <WeekPage /> },
      { path: 'woche/planen', element: <PlanWizardPage /> },
      { path: 'einkauf', element: <ShoppingPage /> },
      { path: 'rezepte', element: <RecipesPage /> },
      { path: 'rezepte/:id', element: <RecipeDetailPage /> },
      { path: 'profil', element: <ProfilePage /> },
      // Earlier names of the profile tab.
      { path: 'kueche', element: <Navigate to="/profil" replace /> },
      { path: 'einstellungen', element: <Navigate to="/profil" replace /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  // Full-screen cooking mode without the tab bar.
  { path: '/kochen/:id', element: <CookingPage /> },
])
