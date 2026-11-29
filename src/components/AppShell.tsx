import { Outlet, ScrollRestoration } from 'react-router'
import { TabBar } from './TabBar'

export function AppShell() {
  return (
    <div className="min-h-dvh pt-[env(safe-area-inset-top)] pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
      <main className="mx-auto max-w-xl px-4">
        <Outlet />
      </main>
      <TabBar />
      <ScrollRestoration />
    </div>
  )
}
