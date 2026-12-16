# CLAUDE.md

Web app that answers "Was koche ich diese Woche?": weekly recipe suggestions, automatic
allocation to cooking days, a computed shopping list and (later) a cooking mode.

**Product spec and all decisions: [`docs/SPEC.md`](docs/SPEC.md).** Read it before changing
domain logic. Milestones M1–M5 are listed there; do not build ahead of the current milestone.

## Stack

- Vite + React 19 + TypeScript (strict, `noUncheckedIndexedAccess`)
- Tailwind CSS v4 (CSS-first config in `src/index.css`, no `tailwind.config.js`)
- React Router (`react-router`, data router in `src/router.tsx`)
- TanStack Query for all data access (`src/data/`)
- Supabase (`@supabase/supabase-js`): Postgres, Auth (e-mail code and magic link), Row Level Security
- Vitest (unit tests for pure logic), ESLint (flat config, typescript-eslint)
- TypeScript is pinned to 6.0.x because typescript-eslint does not support TS 7 yet.

## Commands

```bash
npm run dev        # dev server on http://localhost:5173 (port is fixed, it is the auth redirect URL)
npm run build      # type check (tsc -b) + production build
npm run lint       # eslint
npm test           # vitest run (watch mode: npm run test:watch)
npm run typecheck  # tsc -b only
```

Supabase (project ref `hpmjfbpxtllzrdkakaiw`, region Zurich). The CLI runs via `npx supabase`
and needs `npx supabase login` once.

```bash
npx supabase link --project-ref hpmjfbpxtllzrdkakaiw   # once per machine
npx supabase migration new <snake_case_name>            # new file in supabase/migrations/
npx supabase db push                                    # apply pending migrations to the linked project
npx supabase gen types typescript --project-id hpmjfbpxtllzrdkakaiw > src/types/database.ts
psql "$SUPABASE_DB_URL" -f supabase/seed.sql            # (re)run the idempotent seed
psql "$SUPABASE_DB_URL" -f supabase/nutrition.sql       # nutrition values, always after the seed
```

Nutrition values (Swiss Food Composition Database, BLV):

```bash
npm run nutrition:import   # fetch from the BLV API -> snapshot + supabase/nutrition.sql (behind a proxy: NODE_USE_ENV_PROXY=1)
npm run nutrition:sql      # regenerate supabase/nutrition.sql from the snapshot, offline
```

Edit `supabase/nutrition/mapping.json` to map new ingredients (BLV food id via
`https://api.webapp.prod.blv.foodcase-services.com/BLV_WebApp_WS/webresources/BLV-api/foods?search=<name>&lang=de`).
The BLV source note must stay visible with every full nutrition table (the recipe's «Nährwerte pro Portion» box)
and in «Profil → Nährwerte».

Recipes and photos: new recipes start as drafts (`recipes.status = 'entwurf'`), which only admins
(`profiles.is_admin`) can read; only the admin publishes them (`veroeffentlicht`). The test account is no admin,
so drafts never show in the app during the test phase. A photo is imported with
`select private.import_recipe_image('<recipe id>', '<image url>')` (SQL as admin or service role): the database
calls the Edge Function `import-recipe-image` via pg_net with a token from the vault. It accepts only the image
generator's CDN host (`ALLOWED_HOSTS`), keeps the original under `recipe-images/originals/` and sets
`recipes.image_url` to a 1200 px JPEG (cached for a year; the `?v=` parameter changes with every import).
Deploy the function with `verify_jwt` off (`supabase/config.jsonc`, MCP `deploy_edge_function`).

Deployment: Vercel builds `main` automatically. `vercel.json` rewrites every path to `index.html`
(client-side routing); without it a reload on e.g. `/woche` returns Vercel's 404 `NOT_FOUND`.
New URLs (e.g. a Vercel domain) must be added to Supabase Auth → URL Configuration → Redirect URLs.

Login: one mail with a 6-digit code (`verifyOtp`, type `email`) and a magic link. The iPhone home-screen
app needs the code because it does not share its storage with Safari, where the link opens. The mail is
`supabase/templates/magic_link.html` (`{{ .Token }}`, `{{ .ConfirmationURL }}`). The hosted project does not
read `config.jsonc`: after every change, paste it into Dashboard → Authentication → Emails → Magic Link.

Test phase without login: with `VITE_AUTO_LOGIN_EMAIL` and `VITE_AUTO_LOGIN_PASSWORD` set (Vercel, `.env.local`),
the app signs in with that account by itself on every device (`src/auth/autoLogin.ts`); «Profil → Konto» says so
instead of offering «Abmelden». If that sign-in fails (offline, paused database), the app shows a retry screen,
never the login page. Remove both variables and redeploy to turn the login back on. The password ends
up in the bundle: only use a separate, auto-confirmed test account without admin rights.

The free Supabase project pauses after a week without requests (status `INACTIVE`, the app cannot connect).
Restore it in the dashboard or with the MCP tool `restore_project`; it takes a few minutes.
To prevent that, a daily Vercel Cron job (`vercel.json`, 04:17 UTC) calls `api/keep-alive.ts`, which calls
`public.keep_alive()` with the publishable key (anon may execute only this function, no table). It cannot wake
a project that is already paused. Check its runs in Vercel → Settings → Cron Jobs or the function logs.

App icon: `public/icon.svg` is the source. `apple-touch-icon.png` (180 px) and `icon-maskable-512.png` are
rendered from it without the corner radius and without transparency (iOS and Android apply their own mask),
`icon-192.png` and `icon-512.png` as they are. Re-render all four when the logo changes.
`manifest.webmanifest` is generated from `APP_NAME` in `vite.config.ts`.

With the Supabase MCP instead of the CLI: `apply_migration`, then rename the local file to the
version returned by `list_migrations`, so local files and remote history stay in sync.
Types via `generate_typescript_types`. Seed via `execute_sql` with the content of `supabase/seed.sql`.

## Layout

```
src/
  lib/         pure, framework-free logic + *.test.ts (allocation, scaling, nutrition, recipe tags, suggestions, shopping list, manual items, week, timers)
  data/        Supabase client, TanStack Query hooks (one file per area)
  cooking/     cooking mode: session hook (localStorage), timers UI, wake lock, Web Audio alarm
  auth/        session context (login page: pages/LoginPage.tsx, code + magic link)
  components/  shared UI (AppShell, TabBar, ui.tsx primitives, icons, recipe/step building blocks, RatingPicker)
  pages/       one component per route
  types/       database.ts is generated, never edit by hand
  config.ts    APP_NAME (also injected into index.html via vite.config.ts)
supabase/
  migrations/  the only way to change the schema
  seed.sql     ingredients, recipes, weekly suggestions (idempotent, fixed UUIDs)
  nutrition.sql generated nutrition values (BLV), runs after seed.sql
  nutrition/   mapping.json (ingredient -> BLV food) and blv-snapshot.json
  templates/   magic_link.html (login mail, also pasted into the dashboard)
  functions/   import-recipe-image: Edge Function (Deno) that stores a recipe photo, called by the database
  config.jsonc local CLI config (auth: signup disabled, redirect localhost:5173, login mail, function verify_jwt)
public/        icon.svg (logo) and the PNG app icons rendered from it
scripts/       nutrition-import.mjs (no dependencies)
api/           keep-alive.ts: Vercel Function for the daily keep-alive cron (the only Vercel server code)
vercel.json    SPA rewrite to index.html (functions under /api take precedence), daily keep-alive cron
docs/SPEC.md   product spec
```

## Conventions

- Code, identifiers and commits in English. All UI text in Swiss German: never «ß», always «ss»;
  metric units only; decimal point (`2.5 dl`).
- Conventional Commits, small and focused (`feat: …`, `fix: …`, `test: …`, `chore: …`, `docs: …`).
- Pure domain logic goes to `src/lib/` as testable functions with Vitest tests. Components stay thin.
- Database changes only through migration files in `supabase/migrations/`, never by hand in the dashboard.
  Every new table gets RLS enabled and policies in the same migration. Run the Supabase security
  advisors after schema changes.
- Weekdays are ISO numbers 1 (Monday) … 7 (Sunday) everywhere.
- The shopping list is always computed from the plan. Only check states (`shopping_checks`,
  `item_key = ingredient_id:unit`) and manual items are stored.
- Colors: use the semantic tokens (`bg-surface`, `bg-card`, `text-ink`, `text-ink-muted`, `bg-primary`,
  `bg-accent`, `text-alert`, …), not the raw palette, so a dark theme can redefine them in one place.
  `lime` (accent) always carries `forest` text. `tomato` (alert) never for small text on cream.
- Reuse the building blocks instead of new variants: `NumberStepper`/`PortionStepper`, `ToggleChip`, `Chip`,
  `StepIcon`, `RecipeTile` (photo with emoji fallback), `RecipeCardBody`, `RecipeRow`, `ScaledIngredientList`, `Card`,
  `Notice`, `Button`, `Sheet`.
  Icons are inline SVGs in `components/icons.tsx` (24px grid, stroke 2, round caps).
- Less is more: show only what the user needs at that moment; details go behind a subtle toggle or a sheet.
- Touch targets at least 44 px (`min-h-11`/`min-h-12`). Mobile first (iPhone portrait), must work on laptop.
- No new libraries without a clear reason; ask first.
- Secrets: `.env.local` is git-ignored. The frontend only ever gets the publishable/anon key,
  never the service role key.
