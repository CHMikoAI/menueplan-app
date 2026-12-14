-- Profile settings (docs/SPEC.md «Profil»), contract phase of
-- 20261214182609_reference_types_and_body_weight. Runs once the deployed app
-- no longer reads the old columns.

-- Reference types replace the side types.
alter table public.recipe_ingredients drop column side_type;
alter table public.user_reference_amounts drop column side_type;
drop type public.side_type;

-- Cooking days and days with little time are chosen every week in the plan wizard.
alter table public.user_settings
  drop column cooking_days,
  drop column short_days;

-- 80 g was the old column default, not a choice: without an own value the
-- target follows from body weight and activity level (80 g without weight).
update public.user_settings set protein_target_g = null where protein_target_g = 80;
