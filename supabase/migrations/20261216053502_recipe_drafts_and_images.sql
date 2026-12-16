-- 1) Entwurfsstatus für Rezepte: Claude legt nur Entwürfe an, veröffentlichen tut der Admin.
create type public.recipe_status as enum ('entwurf', 'veroeffentlicht');

alter table public.recipes
  add column status public.recipe_status not null default 'entwurf';

update public.recipes set status = 'veroeffentlicht';

comment on column public.recipes.status is
  'entwurf: nur für Admins sichtbar. Neue Rezepte starten als Entwurf; veröffentlichen tut ausschliesslich der Admin.';

-- Lesen: veröffentlichte Rezepte für alle eingeloggten User, Entwürfe nur für Admins.
drop policy "recipes: read" on public.recipes;
create policy "recipes: read" on public.recipes
  for select to authenticated
  using (status = 'veroeffentlicht' or (select private.is_admin()));

-- Kindtabellen folgen der Sichtbarkeit des Rezepts.
drop policy "recipe_ingredients: read" on public.recipe_ingredients;
create policy "recipe_ingredients: read" on public.recipe_ingredients
  for select to authenticated
  using (exists (select 1 from public.recipes r where r.id = recipe_ingredients.recipe_id));

drop policy "recipe_steps: read" on public.recipe_steps;
create policy "recipe_steps: read" on public.recipe_steps
  for select to authenticated
  using (exists (select 1 from public.recipes r where r.id = recipe_steps.recipe_id));

drop policy "recipe_step_ingredients: read" on public.recipe_step_ingredients;
create policy "recipe_step_ingredients: read" on public.recipe_step_ingredients
  for select to authenticated
  using (exists (select 1 from public.recipe_steps s where s.id = recipe_step_ingredients.step_id));

create index if not exists recipes_status_idx on public.recipes (status);

-- 2) Öffentlicher Bucket für Rezeptbilder (Lesen per öffentlicher URL, Schreiben nur Service Role).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recipe-images', 'recipe-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- 3) Bildimport: SQL-Funktion ruft die Edge Function import-recipe-image per pg_net auf.
create extension if not exists pg_net;

-- Zufälliges Token nur im Vault; es verlässt die Datenbank nie.
select vault.create_secret(
  encode(extensions.gen_random_bytes(32), 'hex'),
  'image_import_token',
  'Token für die Edge Function import-recipe-image'
);

-- Prüft das Token; ausführbar nur durch die Service Role (Edge Function).
create or replace function public.verify_image_import_token(token text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'image_import_token' and decrypted_secret = token
  );
$$;
revoke execute on function public.verify_image_import_token(text) from public, anon, authenticated;
grant execute on function public.verify_image_import_token(text) to service_role;

-- Startet den Import eines Bildes für ein Rezept; gibt die pg_net-Request-ID zurück.
create or replace function private.import_recipe_image(p_recipe_id uuid, p_source_url text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
  v_request_id bigint;
begin
  select decrypted_secret into v_token
  from vault.decrypted_secrets
  where name = 'image_import_token';

  select net.http_post(
    url := 'https://hpmjfbpxtllzrdkakaiw.supabase.co/functions/v1/import-recipe-image',
    body := jsonb_build_object('recipe_id', p_recipe_id, 'source_url', p_source_url),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-import-token', v_token),
    timeout_milliseconds := 120000
  ) into v_request_id;

  return v_request_id;
end;
$$;
revoke execute on function private.import_recipe_image(uuid, text) from public, anon, authenticated;
