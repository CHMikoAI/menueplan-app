-- The shopping day is optional (docs/SPEC.md «Einkaufstag», decision Mirko).
-- Without one, the allocation counts the freshness rule from the first cooking
-- day. New users start without a fixed day. The check (1..7) still applies to
-- set values; null passes it. The deployed app reads null as Monday until the
-- new version is live, so this change is safe to run first.
alter table public.user_settings
  alter column shopping_day drop not null,
  alter column shopping_day drop default;

comment on column public.user_settings.shopping_day is
  'ISO weekday 1 (Monday) to 7 (Sunday), null = no fixed shopping day.';
