-- Initial schema for the meal planning app.
-- Reference: docs/SPEC.md
-- Conventions:
--   * Weekdays are ISO numbers: 1 = Monday ... 7 = Sunday.
--   * All user data is bound to auth.uid(). Recipes and ingredients are readable
--     by every signed-in user and writable by admins only (profiles.is_admin).
--   * Helper functions live in the non-exposed schema "private".

create schema if not exists private;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.ingredient_category as enum (
  'gemuese_fruechte',
  'fleisch_fisch',
  'milch_eier',
  'brot_backwaren',
  'vorrat_trocken',
  'tiefkuehl',
  'sonstiges'
);

create type public.side_type as enum ('reis', 'pasta', 'quinoa', 'kartoffeln', 'couscous');

create type public.protein_source as enum (
  'fisch',
  'gefluegel',
  'rind',
  'schwein',
  'huelsenfruechte',
  'eier_milch'
);

create type public.freshness as enum ('frisch', 'robust');

create type public.nutrition_source as enum ('schaetzung', 'blv');

create type public.rating_value as enum ('nie_wieder', 'gut', 'favorit');

create type public.unit as enum ('g', 'kg', 'ml', 'l', 'stk', 'el', 'tl', 'prise');

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- Security invoker: reads the caller's own profile row through RLS.
create function private.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = (select auth.uid())),
    false
  );
$$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Content: ingredients, recipes, suggestions
-- ---------------------------------------------------------------------------

create table public.ingredients (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category public.ingredient_category not null default 'sonstiges',
  default_unit public.unit not null default 'g',
  grams_per_piece numeric(8, 2) check (grams_per_piece > 0),
  kcal_per_100g numeric(7, 2) not null default 0 check (kcal_per_100g >= 0),
  protein_per_100g numeric(6, 2) not null default 0 check (protein_per_100g >= 0),
  carbs_per_100g numeric(6, 2) not null default 0 check (carbs_per_100g >= 0),
  fat_per_100g numeric(6, 2) not null default 0 check (fat_per_100g >= 0),
  fiber_per_100g numeric(6, 2) not null default 0 check (fiber_per_100g >= 0),
  nutrition_source public.nutrition_source not null default 'schaetzung',
  is_pantry_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  image_url text,
  base_portions smallint not null default 2 check (base_portions between 1 and 20),
  active_minutes smallint not null check (active_minutes > 0),
  total_minutes smallint not null check (total_minutes >= active_minutes),
  freshness public.freshness not null,
  protein_source public.protein_source not null,
  cuisine text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  ingredient_id uuid not null references public.ingredients (id) on delete restrict,
  position smallint not null default 0,
  amount numeric(8, 2) not null check (amount > 0),
  unit public.unit not null,
  side_type public.side_type,
  note text
);

create index recipe_ingredients_recipe_id_idx on public.recipe_ingredients (recipe_id, position);
create index recipe_ingredients_ingredient_id_idx on public.recipe_ingredients (ingredient_id);

create table public.recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  position smallint not null check (position > 0),
  title text,
  content text not null,
  timer_seconds integer check (timer_seconds > 0),
  unique (recipe_id, position)
);

create table public.weekly_suggestions (
  week_start date not null check (extract(isodow from week_start) = 1),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  position smallint not null check (position > 0),
  primary key (week_start, recipe_id),
  unique (week_start, position)
);

create index weekly_suggestions_recipe_id_idx on public.weekly_suggestions (recipe_id);

-- ---------------------------------------------------------------------------
-- User data
-- ---------------------------------------------------------------------------

create table public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  default_portions smallint not null default 2 check (default_portions between 1 and 12),
  shopping_day smallint not null default 1 check (shopping_day between 1 and 7),
  cooking_days smallint[] not null default '{1,3,5}'
    check (cooking_days <@ '{1,2,3,4,5,6,7}'::smallint[]),
  short_days smallint[] not null default '{}'
    check (short_days <@ '{1,2,3,4,5,6,7}'::smallint[]),
  excluded_tags text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function private.set_updated_at();

create table public.user_reference_amounts (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  side_type public.side_type not null,
  grams_per_portion numeric(6, 1) not null check (grams_per_portion > 0),
  primary key (user_id, side_type)
);

create table public.user_pantry (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ingredient_id uuid not null references public.ingredients (id) on delete cascade,
  primary key (user_id, ingredient_id)
);

create index user_pantry_ingredient_id_idx on public.user_pantry (ingredient_id);

create table public.ratings (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  rating public.rating_value not null,
  cooked_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

create index ratings_recipe_id_idx on public.ratings (recipe_id);

create table public.recipe_notes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  note text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

create index recipe_notes_recipe_id_idx on public.recipe_notes (recipe_id);

create trigger recipe_notes_set_updated_at
  before update on public.recipe_notes
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Meal plans and shopping
-- ---------------------------------------------------------------------------

create table public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_start date not null check (extract(isodow from week_start) = 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, week_start)
);

create trigger meal_plans_set_updated_at
  before update on public.meal_plans
  for each row execute function private.set_updated_at();

create table public.meal_plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.meal_plans (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete restrict,
  day smallint not null check (day between 1 and 7),
  portions smallint not null check (portions between 1 and 20),
  created_at timestamptz not null default now()
);

create index meal_plan_items_plan_id_idx on public.meal_plan_items (plan_id);
create index meal_plan_items_recipe_id_idx on public.meal_plan_items (recipe_id);

create table public.shopping_checks (
  plan_id uuid not null references public.meal_plans (id) on delete cascade,
  item_key text not null,
  checked_at timestamptz not null default now(),
  primary key (plan_id, item_key)
);

create table public.manual_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.meal_plans (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 200),
  category public.ingredient_category not null default 'sonstiges',
  checked boolean not null default false,
  created_at timestamptz not null default now()
);

create index manual_items_plan_id_idx on public.manual_items (plan_id);

-- ---------------------------------------------------------------------------
-- Privileges: nothing for anon, CRUD for authenticated (narrowed by RLS)
-- ---------------------------------------------------------------------------

revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Users may only change their display name, never is_admin.
revoke insert, update, delete on public.profiles from authenticated;
grant update (display_name) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.ingredients enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.recipe_steps enable row level security;
alter table public.weekly_suggestions enable row level security;
alter table public.user_settings enable row level security;
alter table public.user_reference_amounts enable row level security;
alter table public.user_pantry enable row level security;
alter table public.ratings enable row level security;
alter table public.recipe_notes enable row level security;
alter table public.meal_plans enable row level security;
alter table public.meal_plan_items enable row level security;
alter table public.shopping_checks enable row level security;
alter table public.manual_items enable row level security;

-- profiles
create policy "profiles: read own" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Content tables: read for everyone signed in, write for admins.
-- Separate policies per command to avoid overlapping permissive SELECT policies.
do $$
declare
  t text;
begin
  foreach t in array array[
    'ingredients', 'recipes', 'recipe_ingredients', 'recipe_steps', 'weekly_suggestions'
  ] loop
    execute format(
      'create policy %I on public.%I for select to authenticated using (true)',
      t || ': read', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select private.is_admin()))',
      t || ': admin insert', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))',
      t || ': admin update', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select private.is_admin()))',
      t || ': admin delete', t);
  end loop;
end;
$$;

-- User tables: own rows only.
do $$
declare
  t text;
begin
  foreach t in array array[
    'user_settings', 'user_reference_amounts', 'user_pantry', 'ratings', 'recipe_notes', 'meal_plans'
  ] loop
    execute format(
      'create policy %I on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
      t || ': own rows', t);
  end loop;
end;
$$;

-- Plan tables: ownership via meal_plans.user_id.
do $$
declare
  t text;
begin
  foreach t in array array['meal_plan_items', 'shopping_checks', 'manual_items'] loop
    execute format(
      'create policy %I on public.%I for all to authenticated '
      'using (exists (select 1 from public.meal_plans mp where mp.id = plan_id and mp.user_id = (select auth.uid()))) '
      'with check (exists (select 1 from public.meal_plans mp where mp.id = plan_id and mp.user_id = (select auth.uid())))',
      t || ': own plan', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- New users: profile, default settings and default pantry
-- ---------------------------------------------------------------------------

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(new.email, '@', 1))
  on conflict (id) do nothing;

  -- Defaults: 2 portions, shopping on Monday, cooking Mon/Wed/Fri (column defaults).
  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.user_pantry (user_id, ingredient_id)
  select new.id, i.id
  from public.ingredients i
  where i.is_pantry_default
  on conflict do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Backfill users that existed before this migration.
insert into public.profiles (id, display_name)
select u.id, split_part(u.email, '@', 1) from auth.users u
on conflict (id) do nothing;

insert into public.user_settings (user_id)
select u.id from auth.users u
on conflict (user_id) do nothing;

-- ---------------------------------------------------------------------------
-- RPC: save a meal plan atomically (create the plan or replace its items)
-- ---------------------------------------------------------------------------

create function public.save_meal_plan(p_week_start date, p_items jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_plan_id uuid;
begin
  insert into public.meal_plans (user_id, week_start)
  values ((select auth.uid()), p_week_start)
  on conflict (user_id, week_start) do update set updated_at = now()
  returning id into v_plan_id;

  delete from public.meal_plan_items where plan_id = v_plan_id;

  insert into public.meal_plan_items (plan_id, recipe_id, day, portions)
  select v_plan_id, r.recipe_id, r.day, r.portions
  from jsonb_to_recordset(p_items) as r (recipe_id uuid, day smallint, portions smallint);

  return v_plan_id;
end;
$$;

revoke all on function public.save_meal_plan(date, jsonb) from public, anon;
grant execute on function public.save_meal_plan(date, jsonb) to authenticated;
