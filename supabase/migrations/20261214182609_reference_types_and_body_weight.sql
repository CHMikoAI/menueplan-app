-- Profile settings (docs/SPEC.md «Profil»), expand phase:
-- 1. Reference amounts per portion for typical dishes instead of side dishes only.
-- 2. Protein need from body weight and activity; protein_target_g becomes an optional override.
-- The old columns (side_type, cooking_days, short_days) are dropped in a later migration,
-- once the deployed app no longer reads them.

-- ---------------------------------------------------------------------------
-- Reference types
-- ---------------------------------------------------------------------------

create type public.reference_type as enum (
  'pasta_hauptgang',
  'pasta_beilage',
  'reis',
  'kartoffeln',
  'couscous_quinoa',
  'hackfleisch',
  'fleisch',
  'fisch'
);

-- A tagged recipe line takes its amount from the reference (grams per portion), so it must be weighed.
alter table public.recipe_ingredients
  add column reference_type public.reference_type,
  add constraint recipe_ingredients_reference_type_unit_check
    check (reference_type is null or unit in ('g', 'kg'));

update public.recipe_ingredients
set reference_type = case side_type
    when 'pasta' then 'pasta_hauptgang'
    when 'reis' then 'reis'
    when 'kartoffeln' then 'kartoffeln'
    when 'quinoa' then 'couscous_quinoa'
    when 'couscous' then 'couscous_quinoa'
  end::public.reference_type
where side_type is not null;

-- A user value replaces the standard of a reference type: one row per user and type.
alter table public.user_reference_amounts drop constraint user_reference_amounts_pkey;
alter table public.user_reference_amounts alter column side_type drop not null;
alter table public.user_reference_amounts add column reference_type public.reference_type;

update public.user_reference_amounts
set reference_type = case side_type
    when 'pasta' then 'pasta_hauptgang'
    when 'reis' then 'reis'
    when 'kartoffeln' then 'kartoffeln'
    when 'quinoa' then 'couscous_quinoa'
    when 'couscous' then 'couscous_quinoa'
  end::public.reference_type;

-- quinoa and couscous now share one type: keep one value per user.
delete from public.user_reference_amounts a
using public.user_reference_amounts b
where a.user_id = b.user_id
  and a.reference_type = b.reference_type
  and a.side_type > b.side_type;

alter table public.user_reference_amounts
  alter column reference_type set not null,
  add primary key (user_id, reference_type);

-- ---------------------------------------------------------------------------
-- Protein need
-- ---------------------------------------------------------------------------

create type public.activity_level as enum ('normal', 'sport');

alter table public.user_settings
  add column body_weight_kg smallint check (body_weight_kg between 30 and 250),
  add column activity_level public.activity_level not null default 'normal',
  alter column protein_target_g drop not null,
  alter column protein_target_g drop default;

comment on column public.user_settings.protein_target_g is
  'Own daily protein target in g. Null: computed from body_weight_kg and activity_level (src/lib/protein.ts).';
