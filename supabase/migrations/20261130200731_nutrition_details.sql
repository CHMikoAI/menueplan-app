-- More nutrients per 100 g (Swiss nutrition table) and the link to the Swiss Food Composition
-- Database of the BLV (naehrwertdaten.ch). Values are filled by supabase/nutrition.sql, which
-- scripts/nutrition-import.mjs generates from supabase/nutrition/mapping.json.

alter table public.ingredients
  add column kj_per_100g numeric(7, 2) not null default 0 check (kj_per_100g >= 0),
  add column sugar_per_100g numeric(6, 2) not null default 0 check (sugar_per_100g >= 0),
  add column saturated_fat_per_100g numeric(6, 2) not null default 0 check (saturated_fat_per_100g >= 0),
  add column salt_per_100g numeric(6, 2) not null default 0 check (salt_per_100g >= 0),
  add column blv_id integer,
  add column blv_name text;

comment on column public.ingredients.blv_id is 'Food id in the Swiss Food Composition Database (BLV API /food/{id}).';
comment on column public.ingredients.blv_name is 'Name of the BLV food used for the values (may be the closest match, e.g. Lauch for Frühlingszwiebeln).';
