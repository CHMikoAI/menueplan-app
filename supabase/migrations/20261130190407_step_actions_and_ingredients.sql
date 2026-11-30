-- Step icons and per-step ingredients.
-- * recipe_steps.action: what happens in the step (shown as an icon).
-- * recipe_step_ingredients: which recipe lines a step uses, with the share of the line amount
--   (e.g. 0.75 of the oil in one step, 0.25 in another). Amounts are scaled in the app.

create type public.step_action as enum (
  'ofen',
  'schneiden',
  'braten',
  'kochen',
  'mischen',
  'wuerzen',
  'auftauen',
  'anrichten'
);

alter table public.recipe_steps add column action public.step_action;

create table public.recipe_step_ingredients (
  step_id uuid not null references public.recipe_steps (id) on delete cascade,
  recipe_ingredient_id uuid not null references public.recipe_ingredients (id) on delete cascade,
  share numeric(4, 3) not null default 1 check (share > 0 and share <= 1),
  primary key (step_id, recipe_ingredient_id)
);

create index recipe_step_ingredients_recipe_ingredient_id_idx
  on public.recipe_step_ingredients (recipe_ingredient_id);

revoke all on public.recipe_step_ingredients from anon;
grant select, insert, update, delete on public.recipe_step_ingredients to authenticated;

alter table public.recipe_step_ingredients enable row level security;

-- Same rules as the other content tables: read for everyone signed in, write for admins.
create policy "recipe_step_ingredients: read" on public.recipe_step_ingredients
  for select to authenticated using (true);

create policy "recipe_step_ingredients: admin insert" on public.recipe_step_ingredients
  for insert to authenticated with check ((select private.is_admin()));

create policy "recipe_step_ingredients: admin update" on public.recipe_step_ingredients
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "recipe_step_ingredients: admin delete" on public.recipe_step_ingredients
  for delete to authenticated using ((select private.is_admin()));
