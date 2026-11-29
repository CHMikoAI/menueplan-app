import type { ComponentType, SVGProps } from 'react'
import { NavLink } from 'react-router'
import { BasketIcon, BookIcon, CalendarIcon, SettingsIcon } from './icons'

type Tab = { to: string; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }

const TABS: Tab[] = [
  { to: '/woche', label: 'Woche', Icon: CalendarIcon },
  { to: '/einkauf', label: 'Einkauf', Icon: BasketIcon },
  { to: '/rezepte', label: 'Rezepte', Icon: BookIcon },
  { to: '/einstellungen', label: 'Einstellungen', Icon: SettingsIcon },
]

export function TabBar() {
  return (
    <nav
      aria-label="Hauptnavigation"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-4 px-2 py-2">
        {TABS.map(({ to, label, Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              className="group flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[0.7rem] font-semibold"
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-8 w-14 items-center justify-center rounded-full transition ${
                      isActive ? 'bg-accent text-on-accent' : 'text-ink-muted group-hover:bg-ink/5'
                    }`}
                  >
                    <Icon className="size-6" />
                  </span>
                  <span className={isActive ? 'text-ink' : 'text-ink-muted'}>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
